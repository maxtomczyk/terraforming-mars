import type {Place} from '@/client/components/desktop/map3d/BoardAdapter';
import type {Space3D, TileId} from '@/client/components/desktop/map3d/vendor/board3d/board3d.js';
import {SpaceId} from '@/common/Types';
import {range} from '@/common/utils/utils';

type Point = {x: number, y: number};

/** A small soft picture above the board, in CSS pixels from the corner of the container. */
export type Sprite = Point & {
  picture: 'glint' | 'steam' | 'soot';
  width: number;
  height: number;
  /** From 0 to 1. */
  opacity: number;
};

/** The part of the container that sprites can cover, in CSS pixels. */
export type Area = Point & {width: number, height: number};

/** Smoke that a model of `Board3D` has. `x` and `z` are from the middle of the space. All sizes are in sides of a hex. */
type Plume = {
  picture: 'steam' | 'soot';
  x: number;
  z: number;
  /** The height of the source above the ground. */
  from: number;
  rise: number;
  /** How far the wind blows the smoke to the right. */
  drift: number;
  /** The radius at the source and at the end. */
  radius: readonly [start: number, end: number];
};

/** A space with something that moves. */
type Source = {
  /** Different for every space, so that they don't move in step. */
  seed: number;
  place: Place;
  /** How many pixels higher on screen something is that is one side of a hex above the ground. */
  lift: number;
  /** `undefined` for water. */
  plumes: ReadonlyArray<Plume> | undefined;
};

/** Units of `Place.matrix` along a side of a hex. */
const SIDE = 40;

/** The same plumes as in `scene.js`, which draws them as still smoke. The moving smoke follows them. */
const PLUMES: Partial<Record<TileId, ReadonlyArray<Plume>>> = {
  LAVA_FLOWS: [{picture: 'steam', x: 0, z: -.1, from: .6, rise: .85, drift: .5, radius: [.06, .24]}],
  INDUSTRIAL_CENTER: [
    {picture: 'steam', x: -.5, z: -.4, from: .82, rise: .55, drift: .28, radius: [.05, .16]},
    {picture: 'steam', x: -.3, z: -.52, from: .95, rise: .55, drift: .28, radius: [.05, .16]},
    {picture: 'steam', x: -.1, z: -.6, from: .82, rise: .55, drift: .28, radius: [.05, .16]},
  ],
  MOHOLE_AREA: [{picture: 'steam', x: 0, z: -.08, from: .02, rise: 1, drift: .22, radius: [.08, .2]}],
  MAN_MADE_VOLCANO: [{picture: 'steam', x: 0, z: -.12, from: .62, rise: .7, drift: .35, radius: [.09, .23]}],
  METALLIC_ASTEROID: [{picture: 'steam', x: .12, z: -.2, from: .3, rise: .45, drift: .25, radius: [.04, .14]}],
  CRASHLANDING: [{picture: 'soot', x: 0, z: -.05, from: .12, rise: .85, drift: .3, radius: [.05, .2]}],
  DEIMOS_DOWN: [{picture: 'soot', x: -.1, z: -.2, from: .4, rise: .75, drift: .35, radius: [.07, .24]}],
};

const PUFFS = 5;
/** The time from the source to the end of the plume, in ms. */
const PUFF_LIFE = 6000;
const PUFF_OPACITY = .5;
/** How far the moving smoke goes, as a part of the still plume. Above it, the player sees single clouds. */
const PUFF_REACH = 1.3;

const GLINTS = 7;
/** The time that a glint is there, in ms. */
const GLINT_LIFE = 3600;
const GLINT_OPACITY = .5;
/** Glints stay this close to the middle of a space, clear of the shores and of the trees in front. */
const GLINT_REACH = .52;

/** How long everything takes to appear, in ms. The first moment looks like the board without animations. */
const FADE_IN = 2000;

/** What moves on a board: glints on the oceans, and the smoke of volcanoes and industry. */
export class BoardMotion {
  private readonly sources: ReadonlyArray<Source>;
  /** Where all sprites are at any time. `undefined` when nothing moves on this board. */
  public readonly area: Area | undefined;

  /** `projectAbove` returns where a point is on screen that is one side of a hex above the middle of a space. */
  public constructor(
    spaces: ReadonlyArray<Space3D>,
    places: ReadonlyMap<SpaceId, Place>,
    projectAbove: (id: string) => Point | null) {
    this.sources = spaces.flatMap(({id, tile}, seed) => {
      const plumes = tile === undefined ? undefined : PLUMES[tile];
      if (id === undefined || (plumes === undefined && tile !== 'OCEAN')) {
        return [];
      }
      const place = places.get(id as SpaceId);
      const above = projectAbove(id);
      return place === undefined || above === null ? [] : [{seed, place, lift: place.y - above.y, plumes}];
    });
    this.area = this.sources.length === 0 ? undefined : BoardMotion.areaOf(this.sources);
  }

  /** What to draw `time` ms after the start. Nothing is visible at 0. */
  public sprites(time: number): ReadonlyArray<Sprite> {
    const strength = Math.min(1, time / FADE_IN);
    return this.sources.flatMap((source) => source.plumes === undefined ?
      range(GLINTS).map((index) => BoardMotion.glint(source, index, time, strength)) :
      source.plumes.flatMap((plume, index) =>
        range(PUFFS).map((puff) => BoardMotion.puff(source, plume, index * .37 + puff / PUFFS, time, strength))));
  }

  /** A streak of light, which appears somewhere on the water, moves a little, and disappears. */
  private static glint(source: Source, index: number, time: number, strength: number): Sprite {
    const age = time / GLINT_LIFE + index / GLINTS + BoardMotion.random(source.seed, index);
    const round = Math.floor(age);
    const part = age - round;
    const angle = 2 * Math.PI * BoardMotion.random(source.seed + 100 * index, round);
    const distance = GLINT_REACH * Math.sqrt(BoardMotion.random(source.seed + 100 * index, round + .5));
    const size = .26 + .2 * BoardMotion.random(source.seed + index, round);
    const scale = SIDE * source.place.matrix[0];
    return {
      picture: 'glint',
      ...BoardMotion.pointOf(source, distance * Math.cos(angle) + .16 * (part - .5), distance * Math.sin(angle) - .08, 0),
      width: size * scale,
      height: size * scale * .3,
      opacity: strength * GLINT_OPACITY * Math.sin(Math.PI * part) ** 2,
    };
  }

  /** A cloud of smoke, which rises, grows and disappears. */
  private static puff(source: Source, plume: Plume, start: number, time: number, strength: number): Sprite {
    const part = (time / PUFF_LIFE + start + BoardMotion.random(source.seed, 0)) % 1;
    const way = PUFF_REACH * part;
    const [first, last] = plume.radius;
    // Larger than the plume in the picture, because the edge of a sprite is too faint to see.
    const size = 3 * SIDE * source.place.matrix[0] * (first + (last - first) * way);
    return {
      picture: plume.picture,
      ...BoardMotion.pointOf(source, plume.x + plume.drift * way * way, plume.z, plume.from + plume.rise * way),
      width: size,
      height: size,
      opacity: strength * PUFF_OPACITY * Math.sin(Math.PI * Math.sqrt(part)),
    };
  }

  /** Where a point is on screen that is `x` to the right of the middle of `source`, `z` in front of it, and `height` above. */
  private static pointOf({place, lift}: Source, x: number, z: number, height: number): Point {
    const [a, b, c, d] = place.matrix;
    return {
      x: place.x + SIDE * (a * x + c * z),
      y: place.y + SIDE * (b * x + d * z) - lift * height,
    };
  }

  private static areaOf(sources: ReadonlyArray<Source>): Area {
    // The widest smoke ends below 1.5 sides of a hex from the middle, and the highest below 2 above the ground.
    const reach = 1.5 * Math.max(...sources.map(({place}) => SIDE * place.matrix[0]));
    const left = Math.floor(Math.min(...sources.map(({place}) => place.x)) - reach);
    const right = Math.ceil(Math.max(...sources.map(({place}) => place.x)) + reach);
    const top = Math.floor(Math.min(...sources.map((source) =>
      source.plumes === undefined ? source.place.y - reach : BoardMotion.pointOf(source, 0, -.6, 2.2).y)));
    const bottom = Math.ceil(Math.max(...sources.map(({place}) => place.y)) + reach);
    return {x: left, y: top, width: right - left, height: bottom - top};
  }

  /** A number from 0 to 1 that looks random, and is always the same for the same input. */
  private static random(a: number, b: number): number {
    const value = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
    return value - Math.floor(value);
  }
}
