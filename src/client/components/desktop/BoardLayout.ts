import {SpaceModel} from '@/common/models/SpaceModel';

/** A field on the map. */
export type BoardField = {
  space: SpaceModel;
  /** Horizontal centre of the hex, in SVG units. */
  x: number;
  /** Vertical centre of the hex, in SVG units. */
  y: number;
};

/** Row letters from top to bottom. The printed maps have no row I. */
const ROWS = 'ABCDEFGHJKL';

// The sizes below come from the approved design, in SVG units.
const COLUMN_WIDTH = 69.3;
const ROW_HEIGHT = 60;
const CENTER_X = 312;
const TOP_ROW_Y = 40;
/** Radius of the planet under the standard map, which has nine rows. */
const STANDARD_RADIUS = 318;
const STANDARD_ROWS = 9;
const MARGIN = 8;
/** Extra width on the right. */
const RIGHT_MARGIN = 40;

/**
 * Positions of a game's spaces on the desktop map.
 *
 * Positions follow from the spaces' coordinate labels, so a board of any size fits.
 */
export class BoardLayout {
  /** Every space on the map, left to right and top to bottom. */
  public readonly fields: ReadonlyArray<BoardField>;
  /** Spaces that are not on the map, such as Ganymede Colony. */
  public readonly offBoard: ReadonlyArray<SpaceModel>;
  /** The SVG `viewBox` that shows the whole planet. */
  public readonly viewBox: string;

  public constructor(spaces: ReadonlyArray<SpaceModel>) {
    const rows: Array<Array<SpaceModel>> = Array.from(ROWS, () => []);
    const offBoard: Array<SpaceModel> = [];
    for (const space of spaces) {
      if (space.a9 === undefined) {
        offBoard.push(space);
      } else {
        rows[ROWS.indexOf(space.a9[0])].push(space);
      }
    }

    this.offBoard = offBoard;
    this.fields = rows.flatMap((row, rowIndex) => row
      .toSorted((a, b) => column(a) - column(b))
      .map((space, index) => ({
        space,
        x: CENTER_X + (index - (row.length - 1) / 2) * COLUMN_WIDTH,
        y: TOP_ROW_Y + rowIndex * ROW_HEIGHT,
      })));
    this.viewBox = viewBox(rows.filter((row) => row.length > 0).length);
  }
}

/** The column number in the label of `space`: 10 for 'E10'. */
function column(space: SpaceModel): number {
  return Number(space.a9?.slice(1));
}

function viewBox(rowCount: number): string {
  // The widest row has as many fields as the map has rows, so each extra row widens the map by one column.
  const radius = STANDARD_RADIUS + (rowCount - STANDARD_ROWS) * COLUMN_WIDTH / 2;
  const centerY = TOP_ROW_Y + (rowCount - 1) / 2 * ROW_HEIGHT;
  const size = 2 * (radius + MARGIN);
  return [CENTER_X - radius - MARGIN, centerY - radius - MARGIN, size + RIGHT_MARGIN, size]
    .map((value) => Number(value.toFixed(2)))
    .join(' ');
}
