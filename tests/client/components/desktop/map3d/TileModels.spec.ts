import {expect} from 'chai';
import {TileModels} from '@/client/components/desktop/map3d/TileModels';
import {SpaceType} from '@/common/boards/SpaceType';
import {SpaceModel} from '@/common/models/SpaceModel';
import {TileType} from '@/common/TileType';

const NOT_ON_MARS: ReadonlySet<TileType> = new Set([
  TileType.MOON_MINE,
  TileType.MOON_HABITAT,
  TileType.MOON_ROAD,
  TileType.LUNA_TRADE_STATION,
  TileType.LUNA_MINING_HUB,
  TileType.LUNA_TRAIN_STATION,
  TileType.LUNAR_MINE_URBANIZATION,
  TileType._DEPRECATED_MARTIAN_NATURE_WONDERS,
  TileType.MARS_NOMADS,
  TileType._DEPRECATED_REY_SKYWALKER,
]);
const MODELLED: ReadonlySet<TileType> = new Set([TileType.OCEAN, TileType.GREENERY, TileType.CITY]);
const MARS_TILES = Object.values(TileType)
  .filter((tileType): tileType is TileType => typeof tileType === 'number' && !NOT_ON_MARS.has(tileType));

/** Half of a hex, from corner to corner. */
const HEX_RADIUS = 37;
/** Below the clouds of `PlanetSurface`. */
const HIGHEST = 25;

describe('TileModels', () => {
  function spaceModel(overrides?: Partial<SpaceModel>): SpaceModel {
    return {id: '10', spaceType: SpaceType.LAND, bonus: [], ...overrides};
  }

  for (const tileType of MARS_TILES) {
    it('has a model that stays on its space: ' + TileType[tileType], () => {
      const parts = TileModels.forTile(spaceModel({tileType}));

      expect(parts).is.not.empty;
      for (const {shape, at: [x, y, z], size: [width, height]} of parts) {
        expect(Math.hypot(x, z) + width / 2, shape).is.at.most(HEX_RADIUS);
        expect(y + height, shape).is.at.most(HIGHEST);
      }
    });

    it('has a picture, or a model that replaces it: ' + TileType[tileType], () => {
      expect(TileModels.pictureHeight(tileType) === undefined).eq(MODELLED.has(tileType));
    });
  }

  it('draws nothing for a space without a tile', () => {
    expect(TileModels.forTile(spaceModel())).is.empty;
  });

  for (const tileType of [TileType.GREENERY, TileType.CITY]) {
    it(`varies between spaces, but not on the same one: ${TileType[tileType]}`, () => {
      const model = TileModels.forTile(spaceModel({tileType}));

      expect(TileModels.forTile(spaceModel({tileType}))).deep.eq(model);
      expect(TileModels.forTile(spaceModel({tileType, id: '11'}))).does.not.deep.eq(model);
    });
  }

  it('sets the kinds of empty spaces apart', () => {
    const looks = [
      spaceModel(),
      spaceModel({spaceType: SpaceType.OCEAN}),
      spaceModel({spaceType: SpaceType.COVE}),
      spaceModel({highlight: 'volcanic'}),
      spaceModel({highlight: 'noctis'}),
    ].map((space) => JSON.stringify(TileModels.forEmptySpace(space)));

    expect(new Set(looks).size).eq(looks.length);
  });

  it('leaves a restricted space bare', () => {
    expect(TileModels.forEmptySpace(spaceModel({spaceType: SpaceType.RESTRICTED}))).is.empty;
  });
});
