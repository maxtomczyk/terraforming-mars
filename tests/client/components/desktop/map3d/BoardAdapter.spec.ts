import {expect} from 'chai';
import {BoardLayout} from '@/client/components/desktop/BoardLayout';
import {Greening} from '@/client/components/desktop/Greening';
import {BoardAdapter} from '@/client/components/desktop/map3d/BoardAdapter';
import {terraformProgress} from '@/client/components/desktop/map3d/vendor/board3d/from-game.js';
import {SpaceBonus} from '@/common/boards/SpaceBonus';
import {SpaceType} from '@/common/boards/SpaceType';
import {GameModel} from '@/common/models/GameModel';
import {SpaceModel} from '@/common/models/SpaceModel';
import {HAZARD_TILES, TileType} from '@/common/TileType';
import {SpaceId} from '@/common/Types';
import ownTurn from '../fixtures/own-turn.json';

describe('BoardAdapter', () => {
  const game = ownTurn.game as unknown as GameModel;

  /** The spaces on Mars, without tiles. The first has `overrides`. */
  function spacesWith(overrides?: Partial<SpaceModel>): Array<SpaceModel> {
    return new BoardLayout(game.spaces).fields.map(({space}, index) => ({
      ...space,
      tileType: undefined,
      color: undefined,
      ...(index === 0 ? overrides : undefined),
    }));
  }

  function stateOf(spaces: ReadonlyArray<SpaceModel>, tilesHidden = false) {
    return BoardAdapter.state(spaces, .5, tilesHidden, (color) => `paint of ${color}`);
  }

  for (const run of [
    {tileType: undefined, expected: true},
    {tileType: TileType.CITY, expected: true},
    {tileType: TileType.NEW_HOLLAND, expected: true},
    {tileType: TileType.MARS_NOMADS, expected: false},
    {tileType: TileType.MOON_MINE, expected: false},
    {tileType: TileType._DEPRECATED_REY_SKYWALKER, expected: false},
  ] as const) {
    it('supports only tiles with a model ' + JSON.stringify(run), () => {
      expect(BoardAdapter.supports(spacesWith({tileType: run.tileType}))).eq(run.expected);
    });
  }

  it('has a model for every hazard', () => {
    for (const tileType of HAZARD_TILES) {
      expect(BoardAdapter.supports(spacesWith({tileType})), TileType[tileType]).is.true;
    }
  });

  it('supports only boards with 61 spaces on Mars', () => {
    expect(BoardAdapter.supports(spacesWith().slice(1))).is.false;
    expect(BoardAdapter.supports([...spacesWith(), {id: '64', spaceType: SpaceType.LAND, bonus: []}])).is.false;
    expect(BoardAdapter.supports(spacesWith({spaceType: SpaceType.COLONY}))).is.false;
  });

  it('describes tiles and owners', () => {
    const [first] = stateOf(spacesWith({tileType: TileType.CITY, color: 'red'})).spaces;

    expect([first.id, first.row, first.col, first.tile]).deep.eq(['03', 0, 0, 'CITY']);
    expect(first.owner).deep.eq({color: 'paint of red', shape: 'triangle'});
  });

  it('leaves out tiles and owners while the tiles are hidden', () => {
    const [first] = stateOf(spacesWith({tileType: TileType.CITY, color: 'red', bonus: [SpaceBonus.PLANT]}), true).spaces;

    expect([first.tile, first.owner, first.bonuses]).deep.eq([undefined, undefined, ['plant']]);
  });

  it('leaves out what has no picture, for the flat icons to show', () => {
    const [first] = stateOf(spacesWith({color: 'pink', bonus: [SpaceBonus.PLANT, SpaceBonus.HEAT]})).spaces;

    expect([first.owner, first.bonuses]).deep.eq([undefined, []]);
    expect(BoardAdapter.drawsOwner('pink')).is.false;
    expect(BoardAdapter.drawsBonuses([SpaceBonus.PLANT, SpaceBonus.HEAT])).is.false;
  });

  for (const run of [
    {temperature: -30, oxygenLevel: 0, oceans: 0},
    {temperature: -14, oxygenLevel: 5, oceans: 4},
    {temperature: 8, oxygenLevel: 14, oceans: 9},
  ]) {
    it('gets the same level from Greening as from the module ' + JSON.stringify(run), () => {
      expect(Greening.forGame({...game, ...run})).closeTo(terraformProgress(run), 1e-9);
    });
  }

  it('has the approved view on the approved screen', () => {
    // The region of a window of 1440 x 900 px, which starts at 195, 100 in the picture of 1440 x 624 px.
    const {x, y, scale} = BoardAdapter.view({width: 698, height: 513}, {width: 792, height: 652});

    expect({x: x + 195, y: y + 100, scale}).deep.eq({x: 458, y: 368, scale: 34});
  });

  for (const region of [
    {width: 1100, height: 700},
    {width: 400, height: 700},
    {width: 1400, height: 400},
  ]) {
    it('keeps the board inside the region ' + JSON.stringify(region), () => {
      const {x, y, scale} = BoardAdapter.view(region, {width: 792, height: 652});

      expect(x - 7.8 * scale).is.greaterThan(-scale);
      expect(x + 7.8 * scale).is.lessThan(region.width);
      expect(y - 4.3 * scale).is.greaterThan(0);
      expect(y + 6.7 * scale).is.lessThan(region.height);
    });
  }

  it('lays the spaces on the ground that the picture shows', () => {
    const {spaces} = stateOf(spacesWith());
    // A picture that is 30 px per side of a hex wide, 20 px high, and leans to the right.
    const places = BoardAdapter.places(spaces, (id) => {
      const {row, col} = spaces.find((space) => space.id === id) ?? {row: 0, col: 0};
      const x = (col - (9 - Math.abs(row - 4) - 1) / 2) * Math.sqrt(3);
      const z = row * 1.5;
      return {x: 100 + 30 * x + 5 * z, y: 20 * z};
    });

    expect(places.size).eq(61);
    for (const id of ['03', '33', '63'] as ReadonlyArray<SpaceId>) {
      const expected = [30 / 40, 0, 5 / 40, 20 / 40];
      places.get(id)?.matrix.forEach((value, index) => expect(value, id).closeTo(expected[index], 1e-9));
    }
  });

  it('has no places before the board is built', () => {
    expect(BoardAdapter.places(stateOf(spacesWith()).spaces, () => null).size).eq(0);
  });
});
