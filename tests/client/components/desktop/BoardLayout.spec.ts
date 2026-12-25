import {expect} from 'chai';
import {BoardLayout} from '@/client/components/desktop/BoardLayout';
import {SpaceName} from '@/common/boards/SpaceName';
import {SpaceType} from '@/common/boards/SpaceType';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {SpaceModel} from '@/common/models/SpaceModel';
import {SpaceId} from '@/common/Types';
import ownTurn from './fixtures/own-turn.json';

const STANDARD = {rows: 'ABCDEFGHJ', lengths: [5, 6, 7, 8, 9, 8, 7, 6, 5]};
const AMAZONIS = {rows: 'ABCDEFGHJKL', lengths: [6, 7, 8, 9, 10, 11, 10, 9, 8, 7, 6]};

describe('BoardLayout', () => {
  function spacesOf(board: typeof STANDARD): Array<SpaceModel> {
    const labels = board.lengths.flatMap((length, row) => Array.from({length}, (_, i) => `${board.rows[row]}${i + 1}`));
    return labels.map((a9, i) => ({
      id: String(i + 3).padStart(2, '0') as SpaceId,
      a9,
      spaceType: SpaceType.LAND,
      bonus: [],
    }));
  }

  for (const run of [
    {name: 'standard', board: STANDARD, expected: {fields: 61, viewBox: '-14 -46 692 652'}},
    {name: 'Amazonis Planitia', board: AMAZONIS, expected: {fields: 91, viewBox: '-83.3 -55.3 830.6 790.6'}},
  ]) {
    it(`places every field once on the ${run.name} map`, () => {
      const spaces = spacesOf(run.board);
      const layout = new BoardLayout(spaces);

      expect(layout.fields.map((field) => field.space)).deep.eq(spaces);
      expect(layout.fields).has.length(run.expected.fields);
      expect(new Set(layout.fields.map(({x, y}) => `${x},${y}`)).size).eq(run.expected.fields);
      expect(layout.viewBox).eq(run.expected.viewBox);
    });

    it(`centres every row of the ${run.name} map`, () => {
      const {fields} = new BoardLayout(spacesOf(run.board));

      for (const letter of run.board.rows) {
        const row = fields.filter((field) => field.space.a9?.[0] === letter);
        expect((row[0].x + row[row.length - 1].x) / 2, letter).closeTo(312, 0.001);
      }
    });
  }

  for (const run of [
    {a9: 'A1', expected: {x: 173.4, y: 40}},
    {a9: 'A5', expected: {x: 450.6, y: 40}},
    {a9: 'B1', expected: {x: 138.75, y: 100}},
    {a9: 'E1', expected: {x: 34.8, y: 280}},
    {a9: 'E5', expected: {x: 312, y: 280}},
    {a9: 'E9', expected: {x: 589.2, y: 280}},
    {a9: 'J1', expected: {x: 173.4, y: 520}},
  ]) {
    it('matches the position in the design ' + JSON.stringify(run), () => {
      const field = new BoardLayout(spacesOf(STANDARD)).fields.find(({space}) => space.a9 === run.a9);

      expect(field?.x).closeTo(run.expected.x, 0.001);
      expect(field?.y).eq(run.expected.y);
    });
  }

  it('orders columns by number', () => {
    const {fields} = new BoardLayout(spacesOf(AMAZONIS).toReversed());

    expect(fields.map((field) => field.space.a9).filter((a9) => a9?.[0] === 'F'))
      .deep.eq(['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11']);
  });

  for (const run of [
    {offBoard: 2, expected: '-14 -46 692 652'},
    {offBoard: 4, expected: '-14 -46 692 652'},
    {offBoard: 5, expected: '-14 -46 792 652'},
    {offBoard: 11, expected: '-14 -46 892 652'},
  ]) {
    it('has room for off-board spaces ' + JSON.stringify(run), () => {
      const offBoard = Array.from({length: run.offBoard}, (_, i): SpaceModel => ({
        id: `c${i + 10}` as SpaceId,
        spaceType: SpaceType.COLONY,
        bonus: [],
      }));

      expect(new BoardLayout([...spacesOf(STANDARD), ...offBoard]).viewBox).eq(run.expected);
    });
  }

  it('separates the spaces that are not on the map', () => {
    const {spaces} = (ownTurn as unknown as PlayerViewModel).game;
    const layout = new BoardLayout(spaces);

    expect(layout.fields).has.length(61);
    expect(layout.offBoard.map((space) => space.id)).to.have.members([
      SpaceName.GANYMEDE_COLONY,
      SpaceName.PHOBOS_SPACE_HAVEN,
      SpaceName.DAWN_CITY,
      SpaceName.LUNA_METROPOLIS,
      SpaceName.MAXWELL_BASE,
      SpaceName.STRATOPOLIS,
    ]);
  });
});
