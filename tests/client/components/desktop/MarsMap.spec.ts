import {mount, VueWrapper} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import BoardSpaceTile from '@/client/components/board/BoardSpaceTile.vue';
import MapSpace from '@/client/components/desktop/MapSpace.vue';
import MarsMap from '@/client/components/desktop/MarsMap.vue';
import OffBoardStrip from '@/client/components/desktop/OffBoardStrip.vue';
import {GameModel} from '@/common/models/GameModel';
import {TileType} from '@/common/TileType';
import {globalConfig} from '../getLocalVue';
import ownTurn from './fixtures/own-turn.json';

describe('MarsMap', () => {
  let resize: (width: number, height: number) => void;
  let observed: Array<Element>;

  // jsdom has no layout, so it has no `ResizeObserver` either.
  class FakeResizeObserver {
    public constructor(callback: (entries: Array<{contentRect: {width: number, height: number}}>) => void) {
      resize = (width, height) => callback([{contentRect: {width, height}}]);
    }
    public observe(element: Element) {
      observed.push(element);
    }
    public disconnect() {
      observed = [];
    }
  }

  beforeEach(() => {
    observed = [];
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function gameModel(): GameModel {
    return structuredClone(ownTurn.game) as unknown as GameModel;
  }

  function createWrapper(game = gameModel()) {
    return mount(MarsMap, {...globalConfig, props: {game}});
  }

  function mapSpaces(wrapper: ReturnType<typeof createWrapper>): Array<VueWrapper<InstanceType<typeof MapSpace>>> {
    return wrapper.findAllComponents(MapSpace);
  }

  it('has every space once, on the map or in the strip', () => {
    const game = gameModel();
    const wrapper = createWrapper(game);
    const offBoard = game.spaces.filter((space) => space.a9 === undefined);

    expect(mapSpaces(wrapper).map((space) => space.props('space').id)).to.have.members(game.spaces.map((space) => space.id));
    expect(wrapper.findAll('.mars-map-space')).has.length(61);
    expect(wrapper.findComponent(OffBoardStrip).props('spaces')).deep.eq(offBoard);
  });

  it('places spaces relative to the corner of the view box', () => {
    const first = mapSpaces(createWrapper()).find((wrapper) => wrapper.props('space').a9 === 'A1');

    // At 173.4, 40 in a view box that starts at -14, -46.
    expect(first?.attributes('style')).eq('left: 187.4px; top: 86px;');
  });

  for (const run of [
    {width: 1584, height: 2000, expected: 'scale(2)'},
    {width: 2000, height: 326, expected: 'scale(0.5)'},
  ]) {
    it('fits the region ' + JSON.stringify(run), async () => {
      const wrapper = createWrapper();
      expect(observed).deep.eq([wrapper.element]);

      resize(run.width, run.height);
      await wrapper.vm.$nextTick();

      const style = wrapper.find('[data-test=layer]').attributes('style');
      // Six off-board spaces need a second column.
      expect(style).to.contain('width: 792px; height: 652px;');
      expect(style).to.contain(run.expected);
    });
  }

  it('stops watching the region when it is removed', () => {
    createWrapper().unmount();

    expect(observed).is.empty;
  });

  for (const ares of [false, true]) {
    it(`uses the tiles of the expansion, Ares ${ares}`, () => {
      const game = gameModel();
      game.gameOptions.expansions.ares = ares;

      expect(mapSpaces(createWrapper(game)).every((wrapper) => wrapper.props('aresExtension') === ares)).to.be.true;
    });
  }

  it('shows a new tile', async () => {
    const game = gameModel();
    const wrapper = createWrapper(game);
    const tiles = wrapper.findAllComponents(BoardSpaceTile).length;

    const index = game.spaces.findIndex((space) => space.a9 !== undefined && space.tileType === undefined);
    const spaces = game.spaces.with(index, {...game.spaces[index], tileType: TileType.CITY, color: 'red'});
    await wrapper.setProps({game: {...game, spaces}});

    expect(wrapper.findAllComponents(BoardSpaceTile)).has.length(tiles + 1);
  });
});
