import {CloudDrift} from '@/client/components/desktop/map3d/CloudDrift';
import {BoardMotion, Sprite} from '@/client/components/desktop/map3d/BoardMotion';
import type {View} from '@/client/components/desktop/map3d/vendor/board3d/board3d.js';

/** The shortest time between two pictures, in ms. Fast enough for slow smoke, and half the work of most screens. */
const FRAME_TIME = 1000 / 30;
/** Screens are not exact, so a frame may be this much too early, in ms. */
const TOLERANCE = 4;
/** The longest step between two pictures, in ms, so that nothing jumps after the browser was busy. */
const LONGEST_STEP = 100;

const COLORS = {steam: '236, 230, 224', soot: '74, 64, 60'} as const;

/**
 * See-through layers above the picture of `Board3D`, with everything that moves.
 *
 * Runs only while the player wants it and can see it. Without it, the picture is the still board.
 */
export class BoardAnimation {
  private canvas: HTMLCanvasElement | undefined;
  private clouds: CloudDrift | undefined;
  private readonly pictures: ReadonlyMap<Sprite['picture'], HTMLCanvasElement> = new Map([
    ['glint', BoardAnimation.paintGlint()],
    ['steam', BoardAnimation.paintPuff(COLORS.steam)],
    ['soot', BoardAnimation.paintPuff(COLORS.soot)],
  ]);
  private motion: BoardMotion | undefined;
  /** How long the animation has run, in ms. */
  private time = 0;
  /** When the last picture was drawn. `undefined` for the first one after a pause. */
  private lastFrame: number | undefined;
  private request: number | undefined;

  private isEnabled = false;
  /** True while the picture below is not finished. */
  private isHeld = true;
  private isInSight = false;

  private readonly observer: IntersectionObserver;
  // jsdom has no `matchMedia`.
  private readonly reducedMotion: MediaQueryList | undefined = window.matchMedia?.('(prefers-reduced-motion: reduce)');

  /** `onClouds` gets the canvas for the clouds, or `undefined` when they have to be in the picture. */
  public constructor(
    private readonly container: HTMLElement,
    private readonly onClouds: (canvas: HTMLCanvasElement | undefined) => void) {
    this.observer = new IntersectionObserver((entries) => {
      this.isInSight = entries[entries.length - 1].isIntersecting;
      this.update();
    });
    this.observer.observe(container);
    document.addEventListener('visibilitychange', this.update);
    this.reducedMotion?.addEventListener('change', this.update);
  }

  /** Turns the animation on or off. It stays off for players who asked their system for less motion. */
  public setEnabled(isEnabled: boolean): void {
    this.isEnabled = isEnabled;
    this.update();
  }

  /** Changes what moves, without a jump in what stays. */
  public setMotion(motion: BoardMotion): void {
    this.motion = motion;
    this.placeCanvas();
    this.draw();
    this.update();
  }

  /** Keeps the clouds on the picture of the board, which was drawn for `picture` and is now moved to `view`. */
  public placeClouds(picture: View, view: View): void {
    this.clouds?.place(picture, view);
    this.clouds?.moveTo(this.time);
  }

  /** Adds the clouds to a copy of the picture of the board. */
  public paintClouds(still: HTMLCanvasElement): void {
    this.clouds?.paintOn(still, this.time);
  }

  /** Stops, with the last picture on screen, to leave the computer to `Board3D`. */
  public hold(): void {
    this.isHeld = true;
    this.update();
  }

  /** Goes on after `hold`. */
  public release(): void {
    this.isHeld = false;
    this.update();
  }

  /** Removes the layer. The animation can't be used again. */
  public dispose(): void {
    this.pause();
    this.observer.disconnect();
    document.removeEventListener('visibilitychange', this.update);
    this.reducedMotion?.removeEventListener('change', this.update);
    this.removeCanvas();
    this.clouds?.dispose();
    this.clouds = undefined;
  }

  /** Starts, pauses or removes the animation, whichever fits now. */
  private readonly update = () => {
    if (!this.isEnabled || this.reducedMotion?.matches === true) {
      this.pause();
      this.removeCanvas();
      this.time = 0;
      this.setClouds(false);
      return;
    }
    // Also while the board is being drawn, so that the picture is without clouds from the start.
    this.setClouds(true);
    const canRun = !this.isHeld && this.isInSight && document.visibilityState === 'visible' && (this.motion?.area !== undefined || this.clouds?.isEmpty === false);
    if (!canRun) {
      this.pause();
      return;
    }
    if (this.canvas === undefined && this.motion?.area !== undefined) {
      this.canvas = this.container.appendChild(document.createElement('canvas'));
      this.canvas.style.position = 'absolute';
      this.placeCanvas();
    }
    this.request ??= window.requestAnimationFrame(this.onFrame);
  };

  private pause(): void {
    if (this.request !== undefined) {
      window.cancelAnimationFrame(this.request);
    }
    this.request = undefined;
    this.lastFrame = undefined;
  }

  private readonly onFrame = (now: number) => {
    this.request = window.requestAnimationFrame(this.onFrame);
    const step = this.lastFrame === undefined ? 0 : now - this.lastFrame;
    if (this.lastFrame !== undefined && step < FRAME_TIME - TOLERANCE) {
      return;
    }
    this.lastFrame = now;
    this.time += Math.min(step, LONGEST_STEP);
    this.draw();
  };

  /** Covers only the part of the board where something moves, because the browser combines all of it for every frame. */
  private placeCanvas(): void {
    const area = this.motion?.area;
    if (this.canvas === undefined) {
      return;
    }
    // One pixel per CSS pixel is enough for soft pictures, also on sharper screens.
    this.canvas.width = area?.width ?? 0;
    this.canvas.height = area?.height ?? 0;
    this.canvas.style.left = `${area?.x ?? 0}px`;
    this.canvas.style.top = `${area?.y ?? 0}px`;
  }

  private draw(): void {
    this.clouds?.moveTo(this.time);
    const area = this.motion?.area;
    const context = this.canvas?.getContext('2d') ?? undefined;
    if (this.motion === undefined || area === undefined || context === undefined) {
      return;
    }
    context.globalAlpha = 1;
    context.clearRect(0, 0, area.width, area.height);
    for (const {picture, x, y, width, height, opacity} of this.motion.sprites(this.time)) {
      const image = this.pictures.get(picture);
      if (image !== undefined && opacity > .01) {
        context.globalAlpha = opacity;
        context.drawImage(image, x - area.x - width / 2, y - area.y - height / 2, width, height);
      }
    }
  }

  private setClouds(isMoving: boolean): void {
    if (isMoving === (this.clouds !== undefined)) {
      return;
    }
    const clouds = this.clouds;
    this.clouds = isMoving ? new CloudDrift(this.container) : undefined;
    this.onClouds(this.clouds?.canvas);
    clouds?.dispose();
  }

  private removeCanvas(): void {
    this.canvas?.remove();
    this.canvas = undefined;
  }

  /** A soft, round cloud. */
  private static paintPuff(color: string): HTMLCanvasElement {
    return BoardAnimation.paint(32, 32, (context) => {
      const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16);
      gradient.addColorStop(0, `rgba(${color}, 1)`);
      gradient.addColorStop(.45, `rgba(${color}, .5)`);
      gradient.addColorStop(1, `rgba(${color}, 0)`);
      context.fillStyle = gradient;
      context.fillRect(0, 0, 32, 32);
    });
  }

  /** The light on top of a small wave. */
  private static paintGlint(): HTMLCanvasElement {
    return BoardAnimation.paint(40, 12, (context) => {
      const gradient = context.createLinearGradient(0, 0, 40, 0);
      gradient.addColorStop(0, 'rgba(214, 240, 255, 0)');
      gradient.addColorStop(.5, 'rgba(214, 240, 255, 1)');
      gradient.addColorStop(1, 'rgba(214, 240, 255, 0)');
      context.strokeStyle = gradient;
      context.lineWidth = 2.5;
      context.moveTo(0, 8);
      context.quadraticCurveTo(20, 1, 40, 8);
      context.stroke();
    });
  }

  private static paint(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (context !== null) {
      draw(context);
    }
    return canvas;
  }
}
