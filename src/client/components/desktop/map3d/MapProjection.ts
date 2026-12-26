type Point = {x: number, y: number};

/** A place in the 3D scene: to the right, out of the planet at its middle, and towards the viewer. */
export type Vec3 = readonly [x: number, y: number, z: number];

/** Where something on the map is on screen, in units of `BoardLayout`. */
export type Placement = Point & {
  /** CSS transform that lays a flat element on the ground. */
  flat: string;
  /** Scale of an element that faces the viewer and covers about as much of the screen as a flat one. */
  upright: number;
};

/** Part of a circle that turns with `angle`, in radians from the axis of the planet. */
export type ProfilePoint = {
  /** Distance to the axis. */
  r: number;
  y: number;
  /** Distance from the middle of the map along the ground. */
  flat: number;
};

/** Angle between the middle of the board and its edge, as seen from the centre of the dome. */
const CAP = 20 * Math.PI / 180;
/** Angle between the line of sight and the axis of the planet. */
const TILT = 25 * Math.PI / 180;
/** Distance of the camera, in radii of the board. */
const DISTANCE = 4.4;
/** Radius of the rounded edge between the dome and the body, in radii of the board. */
const EDGE = .06;
/** Depth of the body below the dome, compared with its width. */
const BODY_DEPTH = .85;
/** Distance that puts the outline of the planet in the middle of its square, in radii of the board. */
const SHIFT = .14;
/** The margin of `BoardLayout` around the planet. */
const MARGIN = 8;
/** Room around the board on the canvas, for the glow of the air. */
const CANVAS_MARGIN = 48;
/** Distance over which the slope of the ground is measured. Half of it is about a quarter of a hex. */
const STEP = 32;

/**
 * The curved ground of the 3D map, and how the fixed camera shows it.
 *
 * Positions on the board are those of `BoardLayout`, relative to the middle of the planet. The planet covers the same
 * square as on the flat map, so everything around it can stay where it is.
 */
export class MapProjection {
  /** Radius of the dome, which is far larger than the board. */
  private readonly domeRadius: number;
  private readonly target: Vec3;

  public constructor(
    /** Radius of the planet on the flat map. */
    public readonly radius: number) {
    this.domeRadius = radius / CAP;
    this.target = [0, -this.domeRadius * (1 - Math.cos(CAP)) / 2, 0];
  }

  /** The projection for a flat map of `height`, which has the planet and its margin at the left. */
  public static forMapHeight(height: number): MapProjection {
    return new MapProjection(height / 2 - MARGIN);
  }

  /** The place in the scene that is `height` above the ground at `x`, `y` on the board. */
  public surface(x: number, y: number, height = 0): Vec3 {
    const normal = this.normal(x, y);
    const distance = this.domeRadius + height;
    return [normal[0] * distance, normal[1] * distance - this.domeRadius, normal[2] * distance];
  }

  /** The direction straight up from the ground at `x`, `y` on the board. */
  public normal(x: number, y: number): Vec3 {
    const flat = Math.hypot(x, y);
    if (flat === 0) {
      return [0, 1, 0];
    }
    const angle = flat / this.domeRadius;
    return [x / flat * Math.sin(angle), Math.cos(angle), y / flat * Math.sin(angle)];
  }

  /** Cosine of the angle between the ground at `x`, `y` and the line of sight. 1 faces the viewer, 0 is seen from the side. */
  public facing(x: number, y: number): number {
    const place = this.surface(x, y);
    const {position} = this.camera;
    const sight = position.map((value, i) => value - place[i]);
    return this.normal(x, y).reduce((sum, value, i) => sum + value * sight[i], 0) / Math.hypot(...sight);
  }

  /** Where `place` in the scene is on the flat map, relative to the corner of its margin. */
  public toMap([x, y, z]: Vec3): Point {
    const up = y - this.target[1];
    const distance = this.radius * DISTANCE;
    const scale = distance / (distance - up * Math.cos(TILT) - z * Math.sin(TILT));
    const centre = this.radius + MARGIN;
    return {
      x: centre + x * scale,
      y: centre + (z * Math.cos(TILT) - up * Math.sin(TILT)) * scale - SHIFT * this.radius,
    };
  }

  /** Where the space at `x`, `y` on the board is on screen, for elements that are `height` above the ground. */
  public place(x: number, y: number, height = 0): Placement {
    const at = (dx: number, dy: number) => this.toMap(this.surface(x + dx, y + dy, height));
    const [west, east, north, south] = [at(-STEP / 2, 0), at(STEP / 2, 0), at(0, -STEP / 2), at(0, STEP / 2)];
    const matrix = [east.x - west.x, east.y - west.y, south.x - north.x, south.y - north.y].map((value) => value / STEP);
    const [a, b, c, d] = matrix;
    return {
      ...at(0, 0),
      flat: `matrix(${matrix.map((value) => value.toFixed(4)).join(', ')}, 0, 0)`,
      upright: Math.sqrt(a * d - b * c),
    };
  }

  /** The camera that shows the scene as `toMap` says, on a square canvas as large as `canvas`. */
  public get camera(): {position: Vec3, target: Vec3, fieldOfView: number} {
    const distance = this.radius * DISTANCE;
    return {
      position: [0, this.target[1] + distance * Math.cos(TILT), distance * Math.sin(TILT)],
      target: this.target,
      fieldOfView: 2 * Math.atan(this.canvas.size / 2 / distance) * 180 / Math.PI,
    };
  }

  /** The square of the canvas, relative to the corner of the flat map. */
  public get canvas(): {left: number, top: number, size: number} {
    const size = 2 * (this.radius + CANVAS_MARGIN);
    const left = MARGIN - CANVAS_MARGIN;
    return {left, top: left - SHIFT * this.radius, size};
  }

  /**
   * Half of the outline of a cut through the planet, from the middle of the board to the bottom.
   *
   * `offset` moves it outwards, for the layers of the air.
   */
  public profile(offset = 0): ReadonlyArray<ProfilePoint> {
    const points: Array<ProfilePoint> = [];
    const domeSteps = 24;
    for (let i = 0; i <= domeSteps; i++) {
      const angle = CAP * i / domeSteps;
      const distance = this.domeRadius + offset;
      points.push({r: distance * Math.sin(angle), y: distance * Math.cos(angle) - this.domeRadius, flat: this.radius * i / domeSteps});
    }

    const edge = EDGE * this.radius;
    const edgeCentre = {
      r: (this.domeRadius - edge) * Math.sin(CAP),
      y: (this.domeRadius - edge) * Math.cos(CAP) - this.domeRadius,
    };
    const edgeSteps = 8;
    for (let i = 1; i <= edgeSteps; i++) {
      const angle = CAP + (Math.PI / 2 - CAP) * i / edgeSteps;
      points.push({
        r: edgeCentre.r + (edge + offset) * Math.sin(angle),
        y: edgeCentre.y + (edge + offset) * Math.cos(angle),
        flat: this.radius + edge * (angle - CAP),
      });
    }

    const bodyRadius = edgeCentre.r + edge;
    const start = points[points.length - 1].flat;
    const bodySteps = 14;
    for (let i = 1; i <= bodySteps; i++) {
      const angle = Math.PI / 2 * i / bodySteps;
      points.push({
        r: (bodyRadius + offset) * Math.cos(angle),
        y: edgeCentre.y - (bodyRadius * BODY_DEPTH + offset) * Math.sin(angle),
        flat: start + bodyRadius * angle,
      });
    }
    return points;
  }
}
