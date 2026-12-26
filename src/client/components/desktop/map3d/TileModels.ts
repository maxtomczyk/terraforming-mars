import {Vec3} from '@/client/components/desktop/map3d/MapProjection';
import {SpaceType} from '@/common/boards/SpaceType';
import {SpaceModel} from '@/common/models/SpaceModel';
import {TileType} from '@/common/TileType';
import {SpaceId} from '@/common/Types';

/** Simple bodies. Each is 1 wide, 1 high and 1 deep, and stands on the ground. A hex is 1 from corner to corner. */
export type Shape = 'box' | 'cone' | 'trunk' | 'crown' | 'dome' | 'hex' | 'rim' | 'outline' | 'plate' | 'halo';

/**
 * How a body looks, apart from its color.
 *
 * `shade` and `deep` are see-through, for spaces without a tile. `glow` gives light, and `halo` is the light around it.
 */
export type Surface = 'matte' | 'water' | 'glass' | 'glow' | 'halo' | 'line' | 'shade' | 'deep';

/** One body of a model. Lengths are in units of `BoardLayout`. */
export type Part = {
  shape: Shape;
  surface: Surface;
  /** As in CSS: 0xrrggbb. */
  color: number;
  /** The middle of the underside, relative to the middle of the space on the ground. */
  at: Vec3;
  size: Vec3;
  /** Rotation around its own axis, in radians. */
  turn?: number;
};

/** How a tile is shown: as a full model, or as a base that carries the picture of the flat map. */
type TileLook = {model: (random: () => number) => ReadonlyArray<Part>} | {base: number};

/** From corner to corner of a hex. */
const HEX = 74;
/** Leaves a narrow gap between neighbouring tiles. */
const TILE = 73;
/** Height of a base with a picture. */
const BASE_HEIGHT = 7;
/** Tiles start below the ground, which falls away from the middle of a hex. */
const SUNK = -2;

const COLORS = {
  shore: 0xd9b98a,
  water: 0x2f86c9,
  soil: 0x6b4a2f,
  grass: 0x5da343,
  trunk: 0x6a4327,
  leaves: [0x2f7d38, 0x3b9142, 0x27693a, 0x57a548],
  pavement: 0xb9bdc4,
  street: 0x8b919c,
  walls: [0xe9ebef, 0xd5dbe4, 0xc3ccd9, 0xf3efe6],
  windows: 0xffd98a,
  glass: 0xcfe9ff,
} as const;

/** A tile's body: a hex, with a raised rim of the same height as `ground`. */
function slab(ground: number, rim: number, height: number): Array<Part> {
  return [
    {shape: 'hex', surface: 'matte', color: ground, at: [0, SUNK, 0], size: [TILE - 5, height - SUNK, TILE - 5]},
    {shape: 'rim', surface: 'matte', color: rim, at: [0, SUNK, 0], size: [TILE, height - SUNK + .8, TILE]},
  ];
}

function pick<T>(values: ReadonlyArray<T>, random: () => number): T {
  return values[Math.floor(random() * values.length)];
}

function ocean(): ReadonlyArray<Part> {
  return [
    // The rim is higher than the water, so that the ocean looks sunken.
    {shape: 'rim', surface: 'matte', color: COLORS.shore, at: [0, SUNK, 0], size: [TILE, 5, TILE]},
    {shape: 'hex', surface: 'water', color: COLORS.water, at: [0, SUNK, 0], size: [TILE - 5, 3.4, TILE - 5]},
  ];
}

/** Places for trees: one in the middle and two rings. All are inside the hex. */
const TREE_PLACES: ReadonlyArray<readonly [x: number, z: number]> = [
  [0, 0],
  ...Array.from({length: 5}, (_, i) => polar(12.5, i / 5 + .05)),
  ...Array.from({length: 8}, (_, i) => polar(23, i / 8)),
];

/** A place at `distance`, after `part` of a full turn. */
function polar(distance: number, part: number): readonly [x: number, z: number] {
  const angle = 2 * Math.PI * part;
  return [distance * Math.sin(angle), distance * Math.cos(angle)];
}

function greenery(random: () => number): ReadonlyArray<Part> {
  const parts = slab(COLORS.grass, COLORS.soil, 2.5);
  // Leaves out a few places in the outer ring, so that not every forest is the same.
  const skipped = new Set([6, 7, 8, 9, 10, 11, 12, 13].filter(() => random() < .3).slice(0, 3));
  for (const [index, place] of TREE_PLACES.entries()) {
    if (skipped.has(index)) {
      continue;
    }
    const x = place[0] + (random() - .5) * 3;
    const z = place[1] + (random() - .5) * 3;
    const color = pick(COLORS.leaves, random);
    const height = 11 + random() * 7;
    const width = 8 + random() * 2.5;
    const turn = random() * Math.PI;
    parts.push({shape: 'trunk', surface: 'matte', color: COLORS.trunk, at: [x, 2, z], size: [2.2, 5, 2.2], turn});
    if (random() < .6) {
      parts.push(
        {shape: 'cone', surface: 'matte', color, at: [x, 5, z], size: [width, height * .65, width], turn},
        {shape: 'cone', surface: 'matte', color, at: [x, 5 + height * .35, z], size: [width * .72, height * .65, width * .72], turn},
      );
    } else {
      parts.push({shape: 'crown', surface: 'matte', color, at: [x, 5, z], size: [width * 1.15, width, width * 1.15], turn});
    }
  }
  return parts;
}

/** Places and usual heights of the towers of a city. The highest are in the middle, under the top of the dome. */
const TOWERS: ReadonlyArray<{x: number, z: number, height: number}> = [
  {x: 0, z: -1, height: 19},
  {x: -7.5, z: -5, height: 15},
  {x: 7.5, z: -4, height: 16},
  {x: -4, z: 7, height: 12},
  {x: 5.5, z: 6.5, height: 13},
  {x: -13.5, z: 3, height: 9},
  {x: 14, z: 3.5, height: 9},
  {x: 0.5, z: -13.5, height: 10},
  {x: -12, z: -12, height: 6.5},
  {x: 12.5, z: -11.5, height: 6.5},
  {x: 1, z: 15.5, height: 6},
];

function city(random: () => number): ReadonlyArray<Part> {
  const parts = slab(COLORS.pavement, COLORS.street, 3);
  for (const {x, z, height} of TOWERS) {
    const towerHeight = height * (.85 + random() * .15);
    const width = 4.6 + random() * 1.8;
    const depth = 4.6 + random() * 1.8;
    parts.push({shape: 'box', surface: 'matte', color: pick(COLORS.walls, random), at: [x, 3, z], size: [width, towerHeight, depth]});
    // Lit floors, which stick out a little.
    for (let y = 3; y < towerHeight - 1; y += 4) {
      if (random() < .75) {
        parts.push({shape: 'box', surface: 'glow', color: COLORS.windows, at: [x, 3 + y, z], size: [width + .3, .9, depth + .3]});
      }
    }
  }
  parts.push(
    {shape: 'halo', surface: 'halo', color: COLORS.windows, at: [0, 3.6, 0], size: [62, 1, 62]},
    {shape: 'dome', surface: 'glass', color: COLORS.glass, at: [0, 3, 0], size: [55, 22, 55]},
  );
  return parts;
}

const GREY = 0x9a9ca3;
const OCEAN_BLUE = 0x3f7fb5;
const RUST = 0x8a4a33;
const HAZARD = 0x5a3b34;

/**
 * The look of every tile. `undefined` for tiles that are never on Mars.
 *
 * A tile that gets a model of its own only has to change its line here.
 */
const LOOKS: Readonly<Record<TileType, TileLook | undefined>> = {
  [TileType.GREENERY]: {model: greenery},
  [TileType.OCEAN]: {model: ocean},
  [TileType.CITY]: {model: city},

  [TileType.CAPITAL]: {base: GREY},
  [TileType.COMMERCIAL_DISTRICT]: {base: GREY},
  [TileType.ECOLOGICAL_ZONE]: {base: 0x4f8f42},
  [TileType.INDUSTRIAL_CENTER]: {base: GREY},
  [TileType.LAVA_FLOWS]: {base: RUST},
  [TileType.MINING_AREA]: {base: RUST},
  [TileType.MINING_RIGHTS]: {base: RUST},
  [TileType.MOHOLE_AREA]: {base: RUST},
  [TileType.NATURAL_PRESERVE]: {base: 0x4f8f42},
  [TileType.NUCLEAR_ZONE]: {base: GREY},
  [TileType.RESTRICTED_AREA]: {base: GREY},
  [TileType.DEIMOS_DOWN]: {base: RUST},
  [TileType.GREAT_DAM]: {base: OCEAN_BLUE},
  [TileType.MAGNETIC_FIELD_GENERATORS]: {base: GREY},

  [TileType.BIOFERTILIZER_FACILITY]: {base: 0x4f8f42},
  [TileType.METALLIC_ASTEROID]: {base: RUST},
  [TileType.SOLAR_FARM]: {base: GREY},
  [TileType.OCEAN_CITY]: {base: OCEAN_BLUE},
  [TileType.OCEAN_FARM]: {base: OCEAN_BLUE},
  [TileType.OCEAN_SANCTUARY]: {base: OCEAN_BLUE},
  [TileType.DUST_STORM_MILD]: {base: HAZARD},
  [TileType.DUST_STORM_SEVERE]: {base: HAZARD},
  [TileType.EROSION_MILD]: {base: HAZARD},
  [TileType.EROSION_SEVERE]: {base: HAZARD},
  [TileType.MINING_STEEL_BONUS]: {base: RUST},
  [TileType.MINING_TITANIUM_BONUS]: {base: RUST},

  [TileType.MOON_MINE]: undefined,
  [TileType.MOON_HABITAT]: undefined,
  [TileType.MOON_ROAD]: undefined,
  [TileType.LUNA_TRADE_STATION]: undefined,
  [TileType.LUNA_MINING_HUB]: undefined,
  [TileType.LUNA_TRAIN_STATION]: undefined,
  [TileType.LUNAR_MINE_URBANIZATION]: undefined,

  [TileType.WETLANDS]: {base: OCEAN_BLUE},
  [TileType.RED_CITY]: {base: RUST},
  [TileType._DEPRECATED_MARTIAN_NATURE_WONDERS]: undefined,
  [TileType.CRASHLANDING]: {base: RUST},
  [TileType.MARS_NOMADS]: undefined,
  [TileType._DEPRECATED_REY_SKYWALKER]: undefined,
  [TileType.MAN_MADE_VOLCANO]: {base: RUST},
  [TileType.NEW_HOLLAND]: {base: OCEAN_BLUE},
  [TileType.NEURAL_INSTANCE]: {base: 0x3b3f55},
};

/** Numbers from 0 to 1 that look random, but are the same for the same space. */
function randomFor(spaceId: SpaceId): () => number {
  let state = 7;
  for (const letter of spaceId) {
    state = (state * 31 + letter.charCodeAt(0)) >>> 0;
  }
  return () => {
    // Mulberry32.
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** The outline of a space, and what is inside. The colors are those of the pictures on the flat map. */
function mark(outline: number, fill: number, surface: 'shade' | 'deep'): ReadonlyArray<Part> {
  return [
    {shape: 'plate', surface, color: fill, at: [0, 1, 0], size: [HEX, 1, HEX]},
    {shape: 'outline', surface: 'line', color: outline, at: [0, 1.2, 0], size: [HEX, 1, HEX]},
  ];
}

/** What stands on the spaces of the 3D map. */
export class TileModels {
  /** The bodies of the tile on `space`. Empty when there is none. The same space always gets the same trees and towers. */
  public static forTile(space: SpaceModel): ReadonlyArray<Part> {
    const look = space.tileType === undefined ? undefined : LOOKS[space.tileType];
    if (look === undefined) {
      return [];
    }
    return 'model' in look ? look.model(randomFor(space.id)) : slab(look.base, look.base, BASE_HEIGHT - .8);
  }

  /** The marks on the ground of `space` while it has no tile. */
  public static forEmptySpace({spaceType, highlight}: SpaceModel): ReadonlyArray<Part> {
    switch (spaceType) {
    // The off-board cities are not on the planet.
    case SpaceType.RESTRICTED:
    case SpaceType.COLONY: return [];
    case SpaceType.OCEAN: return mark(0x5fb4ee, 0x1f4a66, 'deep');
    case SpaceType.COVE: return mark(highlight === 'volcanic' ? 0xe08a3c : 0x5fb4ee, 0x3a1520, 'shade');
    default:
      switch (highlight) {
      case 'volcanic': return mark(0xe08a3c, 0x3a1520, 'shade');
      case 'noctis': return mark(0xf2ece6, 0xffffff, 'shade');
      default: return mark(0xd8cfc6, 0x3a1520, 'shade');
      }
    }
  }

  /**
   * Height at which the flat map's picture of `tileType` lies on its base.
   *
   * `undefined` for a tile with a model of its own, which replaces the picture.
   */
  public static pictureHeight(tileType: TileType): number | undefined {
    const look = LOOKS[tileType];
    return look !== undefined && 'model' in look ? undefined : BASE_HEIGHT;
  }
}
