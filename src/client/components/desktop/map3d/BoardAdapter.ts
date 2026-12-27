import {MapZoom} from '@/client/components/desktop/MapZoom';
import type {BoardState, Marker, MarkerShape, Space3D, View} from '@/client/components/desktop/map3d/vendor/board3d/board3d.js';
import {spacesFromGame} from '@/client/components/desktop/map3d/vendor/board3d/from-game.js';
import {TILES} from '@/client/components/desktop/map3d/vendor/board3d/tiles.js';
import {SpaceBonus} from '@/common/boards/SpaceBonus';
import {SpaceType} from '@/common/boards/SpaceType';
import {Color} from '@/common/Color';
import {SpaceModel} from '@/common/models/SpaceModel';
import {TileType} from '@/common/TileType';
import {SpaceId} from '@/common/Types';

type Point = {x: number, y: number};
type Size = {width: number, height: number};

/** Where a space is on screen, in CSS pixels. */
export type Place = Point & {
  /** The columns of the matrix that lays a flat hex, in units of `BoardLayout`, on the ground. */
  matrix: readonly [a: number, b: number, c: number, d: number];
};

/** The size of a board on screen, in sides of a hex. `above` and `below` are from its middle. */
export type Extent = {width: number, above: number, below: number};

/** A step from one space to the next: `x` and `z` on the board, `right` and `down` on screen. */
type Step = {x: number, z: number, right: number, down: number};

/** The rows of the standard map. The picture is approved for it. */
const STANDARD_ROWS = 9;
/** The numbers of rows of the maps that were tried in 3D: the standard one, and Amazonis Planitia. */
const ROW_COUNTS: ReadonlyArray<number> = [STANDARD_ROWS, 11];
/** Units of `BoardLayout` along a side of a hex, which is the unit of `Board3D`. */
const SIDE = 40;

// The sizes below come from the approved picture, where a side of a hex is 34 px in a region of 698 x 513 px.
/** Size of the standard board, in sides of a hex. */
const BOARD_WIDTH = 15.6;
const BOARD_HEIGHT = 11;
/** The part of the board's height that is above its middle. The camera shows the front larger than the back. */
const PART_ABOVE = .393;
/** The part of the region above the board, for the buttons and the high tiles. */
const TOP_ROOM = .235;
const BOTTOM_ROOM = .035;
/** Units of `BoardLayout` between the widest row of the board and the right edge of the planet on the flat map. */
const RIGHT_ROOM = 28;

// The camera of `Board3D`, in sides of a hex.
const CAMERA_ANGLE = 47 * Math.PI / 180;
const CAMERA_DISTANCE = 23;
const PLANET_RADIUS = 85;

/** The players whose sign `Board3D` can draw, with the same shape as `PlayerShape`. */
const SHAPES: Partial<Record<Color, MarkerShape>> = {
  red: 'triangle',
  blue: 'plus',
  yellow: 'star',
  green: 'diamond',
  purple: 'circle',
  orange: 'square',
};

/** `Board3D` has only a question mark for the other bonuses. */
const DRAWN_BONUSES: ReadonlySet<SpaceBonus> = new Set([
  SpaceBonus.PLANT, SpaceBonus.STEEL, SpaceBonus.TITANIUM, SpaceBonus.DRAW_CARD,
]);

/** Translates between the game and `Board3D`. Doesn't load three.js. */
export class BoardAdapter {
  /** True when `Board3D` has a model for this shape of board, and for everything on `spaces`, which are those on Mars. */
  public static supports(spaces: ReadonlyArray<SpaceModel>): boolean {
    return BoardAdapter.isHexagon(BoardAdapter.rowLengths(spaces)) &&
      // `spacesFromGame` leaves out the others.
      spaces.every(({id, spaceType}) => spaceType !== SpaceType.COLONY && /^\d+$/.test(id)) &&
      spaces.every(({tileType}) => tileType === undefined || TILES[TileType[tileType]]?.board === 'mars');
  }

  /** The number of spaces in each row of the map, from top to bottom. */
  public static rowLengths(spaces: ReadonlyArray<SpaceModel>): ReadonlyArray<number> {
    const lengths = new Map<string | undefined, number>();
    for (const {a9} of spaces) {
      const row = a9?.[0];
      lengths.set(row, (lengths.get(row) ?? 0) + 1);
    }
    return Array.from(lengths.values());
  }

  /** True for a regular hexagon of a known size. Its middle row has as many spaces as there are rows. */
  private static isHexagon(rows: ReadonlyArray<number>): boolean {
    return ROW_COUNTS.includes(rows.length) &&
      rows.every((length, row) => length === rows.length - Math.abs(row - (rows.length - 1) / 2));
  }

  /** True when `Board3D` draws the sign of `color`. The flat sign has to show the others. */
  public static drawsOwner(color: Color): boolean {
    return SHAPES[color] !== undefined;
  }

  /** True when `Board3D` draws all of `bonuses`. Otherwise, the flat icons have to show them. */
  public static drawsBonuses(bonuses: ReadonlyArray<SpaceBonus>): boolean {
    return bonuses.every((bonus) => DRAWN_BONUSES.has(bonus));
  }

  /**
   * The state of `Board3D` for `spaces`, which it must support.
   *
   * `terraform` goes from 0 to 1. `paint` returns the CSS color of a player.
   */
  public static state(
    spaces: ReadonlyArray<SpaceModel>,
    terraform: number,
    tilesHidden: boolean,
    paint: (color: Color) => string): BoardState {
    const models = spaces.map((space) => ({
      ...space,
      tileType: tilesHidden ? undefined : space.tileType,
      color: tilesHidden || space.color === undefined || !BoardAdapter.drawsOwner(space.color) ? undefined : space.color,
      bonus: BoardAdapter.drawsBonuses(space.bonus) ? space.bonus : [],
    }));
    const marker = (color: string): Marker => ({
      color: paint(color as Color),
      shape: SHAPES[color as Color] ?? 'circle',
    });
    return {spaces: spacesFromGame(models, {TileType, SpaceBonus, marker, rows: BoardAdapter.rowLengths(spaces)}), terraform};
  }

  /** How far a board with `rowCount` rows reaches on screen, in sides of a hex at its middle. */
  public static extent(rowCount: number): Extent {
    return {
      width: BOARD_WIDTH * rowCount / STANDARD_ROWS,
      above: BOARD_HEIGHT * PART_ABOVE * BoardAdapter.reach(rowCount, -1) / BoardAdapter.reach(STANDARD_ROWS, -1),
      below: BOARD_HEIGHT * (1 - PART_ABOVE) * BoardAdapter.reach(rowCount, 1) / BoardAdapter.reach(STANDARD_ROWS, 1),
    };
  }

  /**
   * Where the board goes in `region`, in CSS pixels from its corner.
   *
   * `map` is the size of the flat map, whose off-board spaces keep their places beside the board. `rowCount` is the
   * number of rows on the board.
   */
  public static view(region: Size, map: Size, rowCount: number): View {
    const {width: boardWidth, above, below} = BoardAdapter.extent(rowCount);
    const boardHeight = above + below;
    const fit = MapZoom.fit(region, map);
    const right = region.width / 2 + (map.height - RIGHT_ROOM - map.width / 2) * fit;
    const height = region.height * (1 - TOP_ROOM - BOTTOM_ROOM);
    // Whole pixels, because every change draws the whole picture again.
    const scale = Math.max(1, Math.round(Math.min(right / boardWidth, height / boardHeight)));
    const top = region.height * TOP_ROOM + (height - scale * boardHeight) / 2;
    return {
      x: Math.round(right - scale * boardWidth / 2),
      y: Math.round(top + scale * above),
      scale,
    };
  }

  /**
   * How far the edge of a board is from its middle on screen, in sides of a hex at the middle.
   *
   * `direction` is -1 for the back edge, and 1 for the front edge.
   */
  private static reach(rowCount: number, direction: -1 | 1): number {
    const z = direction * ((rowCount - 1) / 2 * 1.5 + 1);
    // The planet curves away from the camera.
    const drop = PLANET_RADIUS * (1 - Math.cos(z / PLANET_RADIUS));
    const depth = CAMERA_DISTANCE - z * Math.cos(CAMERA_ANGLE) + drop * Math.sin(CAMERA_ANGLE);
    return Math.abs(z * Math.sin(CAMERA_ANGLE) + drop * Math.cos(CAMERA_ANGLE)) * CAMERA_DISTANCE / depth;
  }

  /** The places of `spaces`, from the places of their centres. Leaves out what `project` doesn't know. */
  public static places(
    spaces: ReadonlyArray<Space3D>,
    project: (id: string) => Point | null): ReadonlyMap<SpaceId, Place> {
    const lengths = new Map<number, number>();
    for (const {row, col} of spaces) {
      lengths.set(row, Math.max(lengths.get(row) ?? 0, col + 1));
    }
    const centres = spaces.flatMap(({id, row, col}) => {
      const point = id === undefined ? null : project(id);
      const x = (col - ((lengths.get(row) ?? 0) - 1) / 2) * Math.sqrt(3);
      return point === null ? [] : [{id: id as SpaceId, x, z: row * 1.5, point}];
    });
    return new Map(centres.map((centre) => {
      const steps = centres
        .map(({x, z, point}) => ({x: x - centre.x, z: z - centre.z, right: point.x - centre.point.x, down: point.y - centre.point.y}))
        .filter(({x, z}) => Math.hypot(x, z) > 0 && Math.hypot(x, z) < 2);
      return [centre.id, {...centre.point, matrix: BoardAdapter.fitMatrix(steps)}];
    }));
  }

  /** The matrix that comes closest to all of `steps`, by least squares. */
  private static fitMatrix(steps: ReadonlyArray<Step>): Place['matrix'] {
    const total = (value: (step: Step) => number) => steps.reduce((sum, step) => sum + value(step), 0);
    const xx = total(({x}) => x * x);
    const xz = total(({x, z}) => x * z);
    const zz = total(({z}) => z * z);
    const divisor = (xx * zz - xz * xz) * SIDE;
    const solve = (axis: 'right' | 'down') => {
      const byX = total((step) => step[axis] * step.x);
      const byZ = total((step) => step[axis] * step.z);
      return [(byX * zz - byZ * xz) / divisor, (byZ * xx - byX * xz) / divisor];
    };
    const [a, c] = solve('right');
    const [b, d] = solve('down');
    return [a, b, c, d];
  }
}
