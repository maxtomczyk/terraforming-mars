import type {View} from '@/client/components/desktop/map3d/vendor/board3d/board3d.js';

/** The time until the clouds are back and on the same way again, in ms. */
const CYCLE = 120_000;
// The camera of `Board3D`: the angle to the ground, and the distance to the board in sides of a hex.
const SLOPE = Math.tan(47 * Math.PI / 180);
const DISTANCE = 23;

/**
 * The clouds of `Board3D`, on a canvas of their own that slowly sways to the right and back to the left.
 *
 * The clouds are drawn once and then only moved, so they keep their shapes and never go far from their places.
 */
export class CloudDrift {
  /** How far the clouds go to each side, in sides of a hex. More would bring them above the board. */
  public static readonly REACH = .6;

  /** Where `Board3D` draws the clouds. */
  public readonly canvas = document.createElement('canvas');
  /** Exactly as large as the picture of the board, and cuts off the clouds beside it. */
  private readonly frame = document.createElement('div');
  /** Where the board is in the picture. */
  private view: View | undefined;

  public constructor(container: HTMLElement) {
    Object.assign(this.frame.style, {position: 'absolute', inset: '0', overflow: 'hidden', transformOrigin: '0 0'});
    Object.assign(this.canvas.style, {position: 'absolute', top: '0', transformOrigin: '0 0', willChange: 'transform'});
    this.canvas.width = 0;
    this.frame.append(this.canvas);
    container.append(this.frame);
  }

  /** True when the board has no clouds, or none are drawn yet. */
  public get isEmpty(): boolean {
    return this.canvas.width === 0;
  }

  /** Follows the picture of the board, which was drawn for `picture` and is now moved to `view`. */
  public place(picture: View, view: View): void {
    this.view = picture;
    const zoom = view.scale / picture.scale;
    this.frame.style.transform = zoom === 1 && view.x === picture.x && view.y === picture.y ? '' :
      `translate(${view.x - picture.x * zoom}px, ${view.y - picture.y * zoom}px) scale(${zoom})`;
  }

  /** Moves the clouds to where they are `time` ms after the start. */
  public moveTo(time: number): void {
    if (this.view === undefined) {
      return;
    }
    const {shear, shift} = CloudDrift.sway(this.view, time);
    this.canvas.style.transform = `matrix(1, 0, ${shear}, 1, ${shift}, 0)`;
  }

  /** Adds the clouds to `still`, a copy of the picture of the board, at their places at `time`. */
  public paintOn(still: HTMLCanvasElement, time: number): void {
    const context = still.getContext('2d');
    if (this.view === undefined || this.isEmpty || context === null) {
      return;
    }
    const {shear, shift} = CloudDrift.sway(this.view, time);
    // Both canvases have the same number of pixels per CSS pixel.
    const density = this.canvas.height / this.frame.clientHeight;
    context.setTransform(1, 0, shear, 1, shift * density, 0);
    context.drawImage(this.canvas, (still.width - this.canvas.width) / 2, 0);
    context.resetTransform();
  }

  public dispose(): void {
    this.frame.remove();
  }

  /**
   * How far the clouds are from their places, in CSS pixels: `shift` at the top of the picture, and `shear` more for
   * every pixel further down.
   *
   * This is how a flat ground looks to the camera when it moves sideways: the closer, the faster.
   */
  private static sway({y, scale}: View, time: number): {shear: number, shift: number} {
    const atBoard = CloudDrift.REACH * scale * Math.sin(2 * Math.PI * time / CYCLE);
    const shear = atBoard / (scale * DISTANCE * SLOPE);
    return {shear, shift: atBoard - shear * y};
  }
}
