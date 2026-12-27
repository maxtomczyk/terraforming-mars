import type {Extent} from '@/client/components/desktop/map3d/BoardAdapter';
import type {View} from '@/client/components/desktop/map3d/vendor/board3d/board3d.js';

type Point = {x: number, y: number};
type Area = Point & {width: number, height: number};

// The camera of `Board3D`, in sides of a hex. It never moves or turns.
const ANGLE = 47 * Math.PI / 180;
const DISTANCE = 23;
const PLANET_RADIUS = 85;
/** Hills on the horizon are higher than the planet itself. This is how much lower the player may look, in px. */
const HORIZON_MARGIN = 10;
/** Below this zoom, the camera goes back to the whole board, because the player would not see the difference. */
const SMALLEST_ZOOM = 1.02;

/**
 * Which part of the picture of the board the player looks at.
 *
 * The camera of `Board3D` stays where it is, so a zoom only enlarges a part of the picture, without a change of
 * perspective. That part is always inside the picture at zoom 1, which is `base`. All points are in CSS pixels from the
 * corner of the container.
 */
export class BoardCamera {
  /** A side of a hex is then about 100 px on a screen of 1440 x 900 px. The models have no detail for more. */
  public static readonly MAX_ZOOM = 3;

  private base: View = {x: 0, y: 0, scale: 1};
  /** The part of the container that shows the board. */
  private region: Area = {x: 0, y: 0, width: 0, height: 0};
  private extent: Extent = {width: 0, above: 0, below: 0};
  private zoom = 1;
  /** The top left corner of the visible part, in the picture at zoom 1. */
  private corner: Point = {x: 0, y: 0};

  /** Sets where the whole board is at zoom 1. Keeps the zoom, and what is in the middle. */
  public setBase(region: Area, base: View, extent: Extent): void {
    const middle = this.middle();
    const right = (middle.x - this.base.x) / this.base.scale;
    const down = (middle.y - this.base.y) / this.base.scale;
    this.region = region;
    this.base = base;
    this.extent = extent;
    this.lookAt({x: base.x + right * base.scale, y: base.y + down * base.scale});
  }

  /** Where the board is now. The same as the base at zoom 1. */
  public get view(): View {
    if (!this.isZoomed) {
      return this.base;
    }
    return {...this.toScreen(this.base), scale: this.base.scale * this.zoom};
  }

  public get isZoomed(): boolean {
    return this.zoom > 1;
  }

  /** Zooms, and keeps what is at `point` in its place, as far as the limits allow. */
  public zoomBy(factor: number, point: Point): void {
    const {x, y} = this.toBase(point);
    const zoom = Math.min(BoardCamera.MAX_ZOOM, this.zoom * factor);
    this.zoom = zoom < SMALLEST_ZOOM ? 1 : zoom;
    this.moveTo({
      x: x - (point.x - this.region.x) / this.zoom,
      y: y - (point.y - this.region.y) / this.zoom,
    });
  }

  /** Moves the board to the right and down, as far as the limits allow. */
  public panBy(right: number, down: number): void {
    this.moveTo({x: this.corner.x - right / this.zoom, y: this.corner.y - down / this.zoom});
  }

  /** Goes back to the whole board. */
  public reset(): void {
    this.zoom = 1;
    this.moveTo(this.corner);
  }

  /** Moves only as far as needed to show `point` with `margin` px around it. */
  public reveal(point: Point, margin: number): void {
    const {x, y, width, height} = this.region;
    // On a small region, the margins would overlap.
    const side = Math.min(margin, width / 2);
    const end = Math.min(margin, height / 2);
    this.panBy(
      Math.min(Math.max(point.x, x + side), x + width - side) - point.x,
      Math.min(Math.max(point.y, y + end), y + height - end) - point.y);
  }

  /** The height on screen of the horizon in `view`, `x` px from the left. Above it is the sky. */
  public static horizon(view: View, x: number): number {
    const centre = [0, -PLANET_RADIUS - DISTANCE * Math.sin(ANGLE), -DISTANCE * Math.cos(ANGLE)];
    const length = Math.hypot(...centre);
    const isSky = (y: number) => {
      const right = (x - view.x) / (view.scale * DISTANCE);
      const up = (view.y - y) / (view.scale * DISTANCE);
      const ray = [right, up * Math.cos(ANGLE) - Math.sin(ANGLE), -up * Math.sin(ANGLE) - Math.cos(ANGLE)];
      const along = ray.reduce((sum, value, axis) => sum + value * centre[axis], 0) / Math.hypot(...ray) / length;
      return along < Math.sqrt(1 - (PLANET_RADIUS / length) ** 2);
    };
    let sky = view.y - 100 * view.scale;
    let ground = view.y;
    while (ground - sky > .1) {
      const middle = (sky + ground) / 2;
      if (isSky(middle)) {
        sky = middle;
      } else {
        ground = middle;
      }
    }
    return ground;
  }

  private middle(): Point {
    return {
      x: this.corner.x + this.region.width / this.zoom / 2,
      y: this.corner.y + this.region.height / this.zoom / 2,
    };
  }

  private lookAt({x, y}: Point): void {
    this.moveTo({x: x - this.region.width / this.zoom / 2, y: y - this.region.height / this.zoom / 2});
  }

  /** Moves the corner of the visible part as close to `corner` as the limits allow. */
  private moveTo(corner: Point): void {
    const {x: left, y: top, width, height} = this.region;
    const right = left + width - width / this.zoom;
    const bottom = top + height - height / this.zoom;
    const middle = this.closestOnBoard({x: corner.x + width / this.zoom / 2, y: corner.y + height / this.zoom / 2});
    const x = Math.min(Math.max(middle.x - width / this.zoom / 2, left), right);
    // The horizon is lowest at the sides. As much of the sky as at zoom 1 may stay only until the zoom can hide it.
    const horizon = HORIZON_MARGIN + Math.max(
      BoardCamera.horizon(this.base, x),
      BoardCamera.horizon(this.base, x + width / this.zoom));
    this.corner = {x, y: Math.max(Math.min(middle.y - height / this.zoom / 2, bottom), Math.min(Math.max(top, horizon), bottom))};
  }

  /** Keeps the middle of the visible part on the board, so that the player can't lose it. */
  private closestOnBoard({x, y}: Point): Point {
    const {x: middle, y: widest, scale} = this.base;
    const {width, above, below} = this.extent;
    const down = Math.min(Math.max((y - widest) / scale, -above), below);
    // The board is a hexagon, a bit more than half as wide at the back and at the front.
    const half = width / 2 * scale * (1 - .45 * Math.abs(down) / (down < 0 ? above : below));
    return {x: Math.min(Math.max(x, middle - half), middle + half), y: widest + down * scale};
  }

  private toScreen({x, y}: Point): Point {
    return {
      x: this.region.x + (x - this.corner.x) * this.zoom,
      y: this.region.y + (y - this.corner.y) * this.zoom,
    };
  }

  private toBase({x, y}: Point): Point {
    return {
      x: this.corner.x + (x - this.region.x) / this.zoom,
      y: this.corner.y + (y - this.region.y) / this.zoom,
    };
  }
}
