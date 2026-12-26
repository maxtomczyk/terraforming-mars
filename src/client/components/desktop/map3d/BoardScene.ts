import {BoardAdapter, Place} from '@/client/components/desktop/map3d/BoardAdapter';
import {BoardAnimation} from '@/client/components/desktop/map3d/BoardAnimation';
import {BoardMotion} from '@/client/components/desktop/map3d/BoardMotion';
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
export type SceneBoard = Pick<Board3D, 'update' | 'setHighlight' | 'pick' | 'project' | 'setView' | 'dispose'>;

/** The part of `BoardAnimation` that the scene uses. */
export type SceneAnimation = Pick<BoardAnimation, 'setEnabled' | 'setMotion' | 'hold' | 'release' | 'dispose'>;

/**
 * The life of a `Board3D` in a container.
 *
 * Builds the board only when it looks different, because that blocks the browser for up to seconds. Until then, the
 * last picture stays.
 */
export class BoardScene {
  private readonly board: SceneBoard;
  private readonly animation: SceneAnimation;
  private state: BoardState | undefined;
  /** Describes `state`. */
  private contents: string | undefined;
  private view: View | undefined;
  private highlight = '';
  private isBuilt = false;
  private isReady = false;
  private buildFrame: number | undefined;
  private buildTimer: number | undefined;
  private readyFrame: number | undefined;

  /**
   * Throws an error when the browser can't use WebGL 2.
   *
   * `createBoard` gets what to call every time that the picture is finished.
   */
  public constructor(
    private readonly container: HTMLElement,
    private readonly events: SceneEvents,
    createBoard: (container: HTMLElement, onFinished: () => void) => SceneBoard =
    (container, onReady) => new Board3D({container, quality: 'medium', onReady}),
    createAnimation: (container: HTMLElement) => SceneAnimation = (container) => new BoardAnimation(container)) {
    this.board = createBoard(container, () => this.animation.release());
    // After the board, whose canvas goes below.
    this.animation = createAnimation(container);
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

  /** Puts the board at `view`. Nothing is built before the first call. */
  public setView(view: View): void {
    const isFirst = this.view === undefined;
    if (this.view?.x === view.x && this.view.y === view.y && this.view.scale === view.scale) {
      return;
    }
    this.view = view;
    this.board.setView(view);
    if (isFirst) {
      this.scheduleBuild();
    } else if (this.isBuilt) {
      this.reportPlaces();
    }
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

  /** Frees the graphics card. The scene can't be used again. */
  public dispose(): void {
    this.stop();
    this.container.removeEventListener('webglcontextlost', this.onContextLost, true);
    this.animation.dispose();
    const canvas = this.container.querySelector('canvas');
    this.board.dispose();
    // Browsers allow only a few contexts at a time, and would otherwise keep this one until they collect garbage.
    canvas?.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
  }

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
