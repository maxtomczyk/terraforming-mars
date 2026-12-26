import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import BoardSpace from '@/client/components/BoardSpace.vue';
import Bonus from '@/client/components/Bonus.vue';
import MapSpace from '@/client/components/desktop/MapSpace.vue';
import PlayerShape from '@/client/components/desktop/PlayerShape.vue';
import UndergroundToken from '@/client/components/underworld/UndergroundToken.vue';
import {SpaceBonus} from '@/common/boards/SpaceBonus';
import {SpaceType} from '@/common/boards/SpaceType';
import {SpaceModel} from '@/common/models/SpaceModel';
import {TileType} from '@/common/TileType';
import {globalConfig} from '../getLocalVue';

const TILE_TYPES = Object.values(TileType).filter((tileType): tileType is TileType => typeof tileType === 'number');

describe('MapSpace', () => {
  function spaceModel(overrides?: Partial<SpaceModel>): SpaceModel {
    return {id: '03', spaceType: SpaceType.LAND, bonus: [], ...overrides};
  }

  function createWrapper(overrides?: Partial<SpaceModel>, aresExtension = false) {
    return mount(MapSpace, {...globalConfig, props: {space: spaceModel(overrides), aresExtension}});
  }

  /** Classes, text and tooltip of the tile, with everything on it. */
  function tileOf(component: typeof MapSpace | typeof BoardSpace, space: SpaceModel, aresExtension: boolean) {
    const tile = mount(component, {...globalConfig, props: {space, aresExtension, tileView: 'show'}}).find('[data-test=tile]');
    return {
      classes: tile.classes().filter((name) => name.startsWith('board-')),
      title: tile.attributes('title'),
      html: tile.element.innerHTML,
    };
  }

  for (const aresExtension of [false, true]) {
    for (const tileType of TILE_TYPES) {
      it(`shows the tile of the old view: ${TileType[tileType]}, Ares ${aresExtension}`, () => {
        const space = spaceModel({tileType, color: 'red'});

        expect(tileOf(MapSpace, space, aresExtension)).deep.eq(tileOf(BoardSpace, space, aresExtension));
      });
    }
  }

  it('rotates Crashlanding', () => {
    expect(createWrapper({tileType: TileType.CRASHLANDING, rotated: true}).find('[data-test=tile]').classes())
      .to.contain('board-space-tile--crashlanding-rotated');
  });

  for (const run of [
    {spaceType: SpaceType.LAND, highlight: undefined, expected: 'assets/hex_white.png'},
    {spaceType: SpaceType.LAND, highlight: 'noctis', expected: 'assets/hex_white.png'},
    {spaceType: SpaceType.LAND, highlight: 'volcanic', expected: 'assets/hex_volcanic.png'},
    {spaceType: SpaceType.OCEAN, highlight: undefined, expected: 'assets/hex_blue.png'},
    // An ocean on a volcano looks like an ocean, as in the old view.
    {spaceType: SpaceType.OCEAN, highlight: 'volcanic', expected: 'assets/hex_blue.png'},
    {spaceType: SpaceType.COVE, highlight: undefined, expected: 'assets/pathfinders/cove.png'},
    {spaceType: SpaceType.COVE, highlight: 'volcanic', expected: 'assets/pathfinders/volcanic-cove.png'},
    {spaceType: SpaceType.DEFLECTION_ZONE, highlight: undefined, expected: 'assets/hex_white.png'},
  ] as const) {
    it('has a border for ' + JSON.stringify(run), () => {
      const wrapper = createWrapper({spaceType: run.spaceType, highlight: run.highlight});

      expect(wrapper.find('[data-test=hex] > image').attributes('href')).eq(run.expected);
      expect(wrapper.find('[data-test=tile]').exists()).to.be.false;
    });
  }

  it('sets Noctis City apart from other land', () => {
    const fill = (space: Partial<SpaceModel>) => createWrapper(space).find('path').attributes('fill');

    expect(fill({highlight: 'noctis'})).does.not.eq(fill({}));
  });

  it('shows the outline of a city on a free off-board space', () => {
    const free = createWrapper({spaceType: SpaceType.COLONY});
    const occupied = createWrapper({spaceType: SpaceType.COLONY, tileType: TileType.CITY, color: 'red'});

    expect(free.find('.map-space-reserved').exists()).to.be.true;
    expect(free.find('[data-test=city]').exists()).to.be.true;
    expect(occupied.find('[data-test=city]').exists()).to.be.false;
    expect(createWrapper().find('.map-space-reserved').exists()).to.be.false;
  });

  it('has no hex for a restricted space', () => {
    expect(createWrapper({spaceType: SpaceType.RESTRICTED}).find('[data-test=hex]').exists()).to.be.false;
  });

  const coverRuns: ReadonlyArray<{name: string, space: Partial<SpaceModel>, expected: {bonus: boolean, symbol: boolean}}> = [
    {name: 'empty', space: {}, expected: {bonus: false, symbol: true}},
    {name: 'bonuses', space: {bonus: [SpaceBonus.PLANT, SpaceBonus.PLANT]}, expected: {bonus: true, symbol: false}},
    {name: 'tile', space: {bonus: [SpaceBonus.PLANT], tileType: TileType.OCEAN}, expected: {bonus: false, symbol: false}},
    {name: 'cube', space: {bonus: [SpaceBonus.PLANT], cube: 'martian-nature-wonders'}, expected: {bonus: false, symbol: false}},
    {name: 'land claim', space: {bonus: [SpaceBonus.PLANT], color: 'red'}, expected: {bonus: true, symbol: false}},
  ];
  for (const run of coverRuns) {
    it('shows bonuses, or else the symbol of the hex, only while uncovered: ' + run.name, () => {
      const ocean = createWrapper({...run.space, spaceType: SpaceType.OCEAN});
      const volcano = createWrapper({...run.space, highlight: 'volcanic'});

      expect(ocean.findComponent(Bonus).exists()).eq(run.expected.bonus);
      expect(ocean.findAll('image')).has.length(1); // Only the border.
      expect(volcano.find('[data-test=volcano]').exists()).eq(run.expected.symbol);
    });
  }

  for (const run of [
    {name: 'tile', space: {tileType: TileType.CITY, color: 'blue'}, expected: 'blue'},
    {name: 'land claim', space: {color: 'green'}, expected: 'green'},
    {name: 'protected hazard', space: {tileType: TileType.EROSION_MILD, color: 'bronze'}, expected: 'bronze'},
    {name: 'ocean', space: {tileType: TileType.OCEAN}, expected: undefined},
  ] as const) {
    it('marks the owner: ' + run.name, () => {
      const owner = createWrapper(run.space).findComponent(PlayerShape);

      expect(owner.exists() ? owner.props('color') : undefined).eq(run.expected);
    });
  }

  for (const run of [
    {name: 'greenery', space: {tileType: TileType.GREENERY, color: 'red'}, expected: true},
    {name: 'city', space: {tileType: TileType.CITY, color: 'red'}, expected: false},
    {name: 'empty', space: {}, expected: false},
  ] as const) {
    it('has an oxygen sign above the tiles only for a greenery on screen: ' + run.name, async () => {
      const wrapper = createWrapper(run.space);
      expect(wrapper.find('[data-test=oxygen]').exists()).eq(run.expected);

      await wrapper.setProps({tilesHidden: true});
      expect(wrapper.find('[data-test=oxygen]').exists()).to.be.false;
    });
  }

  for (const run of [
    {space: {gagarin: 0}, expected: {selector: '.gagarin:not(.visited)'}},
    {space: {gagarin: 1}, expected: {selector: '.gagarin.visited'}},
    {space: {cathedral: true}, expected: {selector: '.board-cube--cathedral'}},
    {space: {nomads: true}, expected: {selector: '.board-cube--nomad'}},
    {space: {cube: 'rey-skywalker'}, expected: {selector: '[data-test=cube]'}},
    {space: {excavator: 'red'}, expected: {selector: '.underground-excavator--red'}},
    {space: {undergroundResource: 'plant2'}, expected: {selector: '.underground-token--plant2'}},
    {space: {spaceType: SpaceType.DEFLECTION_ZONE}, expected: {selector: '.board-space-type-deflection-zone'}},
  ] as const) {
    it('has the marker of the old view ' + JSON.stringify(run.space), () => {
      const {selector} = run.expected;
      const old = mount(BoardSpace, {...globalConfig, props: {space: spaceModel(run.space), tileView: 'show'}});

      expect(old.find(selector).exists()).to.be.true;
      expect(createWrapper(run.space).find(selector).exists()).to.be.true;
      expect(createWrapper().find(selector).exists()).to.be.false;
    });
  }

  it('shows only the bonuses while the tiles are hidden', async () => {
    const wrapper = createWrapper({
      bonus: [SpaceBonus.PLANT],
      tileType: TileType.CITY,
      color: 'red',
      cube: 'rey-skywalker',
      excavator: 'red',
      undergroundResource: 'plant2',
    });
    const content = wrapper.find('.map-space-content').element;
    expect(content.children).has.length(5);
    expect(wrapper.findComponent(Bonus).exists()).to.be.false;

    await wrapper.setProps({tilesHidden: true});
    expect(content.children).has.length(1);
    expect(wrapper.findComponent(Bonus).exists()).to.be.true;
  });

  it('leaves an ocean space without bonuses empty while the tiles are hidden', async () => {
    const wrapper = createWrapper({spaceType: SpaceType.OCEAN, tileType: TileType.OCEAN});
    await wrapper.setProps({tilesHidden: true});

    expect(wrapper.findAll('image')).has.length(1);
    expect(wrapper.findComponent(Bonus).exists()).to.be.false;
  });

  const reliefRuns: ReadonlyArray<{
    name: string,
    relief: 'ground' | 'modelled',
    space: Partial<SpaceModel>,
    expected: {bonus: boolean, owner: boolean},
  }> = [
    {name: 'empty', relief: 'ground', space: {highlight: 'volcanic'}, expected: {bonus: false, owner: false}},
    {name: 'bonuses', relief: 'ground', space: {bonus: [SpaceBonus.PLANT, SpaceBonus.STEEL]}, expected: {bonus: false, owner: false}},
    {name: 'other bonuses', relief: 'ground', space: {bonus: [SpaceBonus.PLANT, SpaceBonus.HEAT]}, expected: {bonus: true, owner: false}},
    {name: 'tile', relief: 'modelled', space: {tileType: TileType.GREENERY, color: 'red'}, expected: {bonus: false, owner: false}},
    {name: 'other owner', relief: 'modelled', space: {tileType: TileType.MOHOLE_AREA, color: 'pink'}, expected: {bonus: false, owner: true}},
  ];
  for (const run of reliefRuns) {
    it('leaves out what the 3D map draws, but keeps the rest: ' + run.name, async () => {
      const wrapper = createWrapper(run.space);
      const tileTitle = () => wrapper.findAll('[data-test=tile]').map((tile) => tile.attributes('title'));
      const flatTitle = tileTitle();

      await wrapper.setProps({relief: run.relief});

      expect(wrapper.find('[data-test=hex]').element.children).is.empty;
      expect(wrapper.find('[data-test=oxygen]').exists()).is.false;
      expect(tileTitle()).deep.eq(flatTitle);
      expect(wrapper.findComponent(Bonus).exists()).eq(run.expected.bonus);
      expect(wrapper.findComponent(PlayerShape).exists()).eq(run.expected.owner);
    });
  }

  it('keeps the markers on the 3D map', () => {
    const wrapper = mount(MapSpace, {
      ...globalConfig,
      props: {space: spaceModel({cube: 'rey-skywalker', excavator: 'red', nomads: true}), aresExtension: false, relief: 'ground'},
    });

    expect(wrapper.findAll('[data-test=cube], [data-test=excavator], [data-test=nomads]')).has.length(3);
  });

  it('shows an underground token as unclaimed', () => {
    const token = createWrapper({undergroundResource: 'plant2'}).findComponent(UndergroundToken);

    expect(token.props()).deep.eq({token: {token: 'plant2', shelter: false, active: false}, location: 'board'});
  });
});
