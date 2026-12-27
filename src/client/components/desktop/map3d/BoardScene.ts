import {BoardAdapter, Place} from '@/client/components/desktop/map3d/BoardAdapter';
import {BoardAnimation} from '@/client/components/desktop/map3d/BoardAnimation';
import {BoardMotion} from '@/client/components/desktop/map3d/BoardMotion';
import {CloudDrift} from '@/client/components/desktop/map3d/CloudDrift';
import {Board3D, BoardState, View} from '@/client/components/desktop/map3d/vendor/board3d/board3d.js';
import {SpaceId} from '@/common/Types';

export type SceneEvents = {
  /** The map is on screen for the first time. */
  onReady: () => void;
  /** The spaces are at new places, in CSS pixels from the corner of the container. */
  onPlaced: (places: ReadonlyMap<SpaceId, Place>) => void;
  /** The scene can't draw any more. */
  onFailed: (reason: unknown) => void;
};

/** The part of `Board3D` that the scene uses. */
export type SceneBoard = Pick<Board3D, 'update' | 'setHighlight' | 'pick' | 'project' | 'setView' | 'moveView' | 'settle' | 'copyPicture' | 'setCloudCanvas' | 'shown' | 'dispose'>;

/** The part of `BoardAnimation` that the scene uses. */
export type SceneAnimation = Pick<BoardAnimation, 'setEnabled' | 'setMotion' | 'placeClouds' | 'paintClouds' | 'hold' | 'release' | 'dispose'>;

/** How long the board has to stay in place before it is drawn again, in ms. */
const SETTLE_TIME = 300;

/**
 * The life of a `Board3D` in a container.
 *
 * Builds the board only when it looks different, because that blocks the browser for up to seconds. Until then, the
 * last picture stays.
 */
export class BoardScene {
  private readonly board: SceneBoard;
  private readonly animation: SceneAnimation;
  /** The canvas of `board`. */
  private readonly picture: HTMLCanvasElement | undefined;
  /** The picture of the whole board, below `picture`. Fills the sides while the player zooms out. */
  private readonly still = document.createElement('canvas');
  /** Where `still` shows the board. `undefined` while it is empty. */
  private stillView: View | undefined;
  private state: BoardState | undefined;
  /** Describes `state`. */
  private contents: string | undefined;
  private view: View | undefined;
  /** The view of the whole board. */
  private base: View | undefined;
  private settleTimer: number | undefined;
  /** True while the picture is only scaled. */
  private isMoved = false;
  private highlight = '';
  private isBuilt = false;
  private isReady = false;
  private buildFrame: number | undefined;
  private buildTimer: number | undefined;
  private readyFrame: number | undefined;

  /**
   * Throws an error when the browser can't use WebGL 2.
   *
   * `createBoard` gets what to call for every new picture, and for every one that is finished.
   */
  public constructor(
    private readonly container: HTMLElement,
    private readonly events: SceneEvents,
    createBoard: (container: HTMLElement, onShow: () => void, onFinished: () => void) => SceneBoard =
    (container, onShow, onReady) => new Board3D({container, quality: 'medium', onShow, onReady}),
    createAnimation: (container: HTMLElement, onClouds: (canvas: HTMLCanvasElement | undefined) => void) => SceneAnimation =
    (container, onClouds) => new BoardAnimation(container, onClouds)) {
    this.board = createBoard(container, this.onShow, () => this.animation.release());
    this.picture = container.querySelector('canvas') ?? undefined;
    Object.assign(this.still.style, {position: 'absolute', inset: '0', width: '100%', height: '100%', transformOrigin: '0 0', display: 'none'});
    container.prepend(this.still);
    // After the board, whose canvas goes below.
    this.animation = createAnimation(container, (canvas) => this.board.setCloudCanvas(canvas, CloudDrift.REACH));
    // Captured, because the event doesn't bubble.
    container.addEventListener('webglcontextlost', this.onContextLost, true);
  }

  /** Shows `state` soon, if it is new. */
  public setState(state: BoardState): void {
    // Every answer of the server has new objects, but most of them are the same as before.
    const contents = JSON.stringify(state);
    if (contents !== this.contents) {
      this.contents = contents;
      this.state = state;
      this.scheduleBuild();
    }
  }

  /**
   * Puts the board at `view`, for example after a change of the window. Nothing is built before the first call.
   *
   * `base` is the view of the whole board.
   */
  public setView(view: View, base: View = view): void {
    const isFirst = this.view === undefined;
    if (base.x !== this.base?.x || base.y !== this.base.y || base.scale !== this.base.scale) {
      this.base = base;
      this.stillView = undefined;
    }
    if (this.view?.x === view.x && this.view.y === view.y && this.view.scale === view.scale) {
      return;
    }
    this.stopMoving();
    this.view = view;
    this.board.setView(view);
    if (isFirst) {
      this.scheduleBuild();
    } else if (this.isBuilt) {
      this.reportPlaces();
    }
  }

  /**
   * Moves the board to `view` at once, while the player drags or zooms.
   *
   * The picture is only scaled, and drawn again when nothing moved for a moment. With `isHeld`, that waits for the next
   * call, because drawing would make a slow computer lose the pointer.
   */
  public moveView(view: View, isHeld = false): void {
    if (!this.isBuilt || this.base === undefined) {
      return;
    }
    if (this.view?.x === view.x && this.view.y === view.y && this.view.scale === view.scale) {
      this.settleSoon(isHeld);
      return;
    }
    // Only this moment has the whole board on screen for sure.
    if (this.board.copyPicture(this.still, this.base)) {
      this.stillView = this.base;
      this.animation.paintClouds(this.still);
    }
    this.view = view;
    this.board.moveView(view);
    this.placeClouds();
    this.animation.hold();
    this.placeStill(view);
    this.reportPlaces();
    this.isMoved = true;
    this.settleSoon(isHeld);
  }

  private settleSoon(isHeld: boolean): void {
    window.clearTimeout(this.settleTimer);
    this.settleTimer = undefined;
    if (isHeld || !this.isMoved) {
      return;
    }
    this.settleTimer = window.setTimeout(() => {
      this.settleTimer = undefined;
      this.isMoved = false;
      this.board.settle();
    }, SETTLE_TIME);
  }

  /** Marks the spaces with `ids`, and no others. */
  public setHighlight(ids: ReadonlyArray<SpaceId>): void {
    const highlight = ids.join();
    if (highlight !== this.highlight) {
      this.highlight = highlight;
      this.board.setHighlight(Array.from(ids));
    }
  }

  /** Lets the water and the smoke move, or not. */
  public setAnimated(isAnimated: boolean): void {
    this.animation.setEnabled(isAnimated);
  }

  /** The space at a point of the window. `undefined` outside the board. */
  public pick(clientX: number, clientY: number): SpaceId | undefined {
    return this.board.pick(clientX, clientY) as SpaceId | null ?? undefined;
  }

  /** Where the middle of a space is, in CSS pixels from the corner of the container. */
  public placeOf(id: SpaceId): {x: number, y: number} | undefined {
    return this.board.project(id, 0) ?? undefined;
  }

  /** Frees the graphics card. The scene can't be used again. */
  public dispose(): void {
    this.stop();
    this.container.removeEventListener('webglcontextlost', this.onContextLost, true);
    this.animation.dispose();
    this.still.remove();
    this.board.dispose();
    // Browsers allow only a few contexts at a time, and would otherwise keep this one until they collect garbage.
    this.picture?.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
  }

  /** The new picture has no empty sides. The two would make the air above the horizon too bright. */
  private readonly onShow = () => {
    this.placeClouds();
    if (!this.isMoved) {
      this.still.style.display = 'none';
    }
  };

  private readonly onContextLost = () => {
    this.stop();
    this.events.onFailed('The WebGL context is lost.');
  };

  /** Builds after the next frame, so that the browser first shows what the player just did. */
  private scheduleBuild(): void {
    if (this.view === undefined || this.state === undefined || this.buildFrame !== undefined || this.buildTimer !== undefined) {
      return;
    }
    this.buildFrame = window.requestAnimationFrame(() => {
      this.buildFrame = undefined;
      this.buildTimer = window.setTimeout(() => {
        this.buildTimer = undefined;
        this.build();
      });
    });
  }

  private stop(): void {
    window.cancelAnimationFrame(this.buildFrame ?? 0);
    window.cancelAnimationFrame(this.readyFrame ?? 0);
    window.clearTimeout(this.buildTimer);
    window.clearTimeout(this.settleTimer);
  }

  /** Shows the whole board below the picture, enlarged to `view`. */
  private placeStill(view: View): void {
    const from = this.stillView;
    if (from !== undefined) {
      const zoom = view.scale / from.scale;
      this.still.style.transform = `translate(${view.x - from.x * zoom}px, ${view.y - from.y * zoom}px) scale(${zoom})`;
    }
    const isPictureWhole = this.board.shown?.scale === this.base?.scale;
    this.still.style.display = from === undefined || isPictureWhole ? 'none' : 'block';
  }

  private placeClouds(): void {
    if (this.board.shown !== undefined && this.view !== undefined) {
      this.animation.placeClouds(this.board.shown, this.view);
    }
  }

  /** Forgets a move that was not drawn yet. */
  private stopMoving(): void {
    window.clearTimeout(this.settleTimer);
    this.settleTimer = undefined;
    this.isMoved = false;
    this.still.style.display = 'none';
  }

  private build(): void {
    if (this.state === undefined) {
      return;
    }
    this.animation.hold();
    try {
      this.board.update(this.state);
    } catch (err) {
      this.stop();
      this.events.onFailed(err);
      return;
    }
    this.isBuilt = true;
    this.reportPlaces();
    if (!this.isReady) {
      this.isReady = true;
      // `Board3D` asked for its first frame before this, so it is drawn by then.
      this.readyFrame = window.requestAnimationFrame(() => this.events.onReady());
    }
  }

  private reportPlaces(): void {
    // On the ground, which is where `pick` looks.
    const spaces = this.state?.spaces ?? [];
    const places = BoardAdapter.places(spaces, (id) => this.board.project(id, 0));
    this.events.onPlaced(places);
    this.animation.setMotion(new BoardMotion(spaces, places, (id) => this.board.project(id, 1)));
  }
}
