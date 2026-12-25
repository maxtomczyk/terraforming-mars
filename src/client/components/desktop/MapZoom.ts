type Point = {x: number, y: number};
type Size = {width: number, height: number};

/** Width of a space, in the units of `BoardLayout`. */
const SPACE_WIDTH = 64;
/** Smallest size of a control that a finger hits, in CSS pixels. */
const TAP_SIZE = 44;

/**
 * Sizes of a map that can be larger than its region, which then scrolls.
 *
 * A zoom of 1 fits the whole map in the region.
 */
export class MapZoom {
  public static readonly MIN = 1;
  public static readonly MAX = 4;
  /** The factor of one press on a button. */
  public static readonly STEP = 1.5;

  public static clamp(zoom: number): number {
    return Math.min(MapZoom.MAX, Math.max(MapZoom.MIN, zoom));
  }

  /** The scale at which the whole map fits in the region. */
  public static fit(region: Size, map: Size): number {
    return Math.min(region.width / map.width, region.height / map.height);
  }

  /** The smallest zoom at which a finger can hit every space. `fit` is the scale at a zoom of 1. */
  public static forTapping(fit: number): number {
    return fit > 0 ? MapZoom.clamp(TAP_SIZE / SPACE_WIDTH / fit) : MapZoom.MIN;
  }

  /** Size of what scrolls in the region. The map is in its middle. */
  public static stage(region: Size, map: Size, scale: number): Size {
    return {
      width: Math.max(region.width, map.width * scale),
      height: Math.max(region.height, map.height * scale),
    };
  }

  /** Where the region has to scroll so that `point`, in units of the map, is at `target` in the region. */
  public static scrollTo(point: Point, target: Point, region: Size, map: Size, scale: number): Point {
    const stage = MapZoom.stage(region, map, scale);
    return {
      x: stage.width / 2 + (point.x - map.width / 2) * scale - target.x,
      y: stage.height / 2 + (point.y - map.height / 2) * scale - target.y,
    };
  }

  /** The point of the map, in its units, that is at `target` in the region. The reverse of `scrollTo`. */
  public static pointAt(target: Point, scroll: Point, region: Size, map: Size, scale: number): Point {
    const stage = MapZoom.stage(region, map, scale);
    return {
      x: map.width / 2 + (scroll.x + target.x - stage.width / 2) / scale,
      y: map.height / 2 + (scroll.y + target.y - stage.height / 2) / scale,
    };
  }
}
