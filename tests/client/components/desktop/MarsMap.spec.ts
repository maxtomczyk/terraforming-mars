import {mount, VueWrapper} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import BoardSpaceTile from '@/client/components/board/BoardSpaceTile.vue';
import PurgeWarning from '@/client/components/common/PurgeWarning.vue';
import MapSpace from '@/client/components/desktop/MapSpace.vue';
import MarsGlobe from '@/client/components/desktop/MarsGlobe.vue';
import MarsMap from '@/client/components/desktop/MarsMap.vue';
import OffBoardStrip from '@/client/components/desktop/OffBoardStrip.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {SpaceName} from '@/common/boards/SpaceName';
import {GameModel} from '@/common/models/GameModel';
import {TileType} from '@/common/TileType';
import {SpaceId} from '@/common/Types';
import plUi from '@/locales/pl/ui.json';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import ownTurn from './fixtures/own-turn.json';

describe('MarsMap', () => {
  useFakeLocalStorage();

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
    PreferencesManager.resetForTest();
    setTranslationsForTest(undefined);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    global.localStorage.clear();
    PreferencesManager.resetForTest();
    setTranslationsForTest(undefined);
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

  it('turns the planet green as the game goes on', async () => {
    const game = {...gameModel(), temperature: -30, oxygenLevel: 0, oceans: 0};
    const wrapper = createWrapper(game);
    const globe = wrapper.findComponent(MarsGlobe);
    expect(globe.props('greening')).eq(0);

    await wrapper.setProps({game: {...game, temperature: -14, oxygenLevel: 5, oceans: 4}});
    expect(globe.props('greening')).closeTo(0.41, 0.005);
  });

  it('has nothing to select without a choice', () => {
    expect(createWrapper().find('[data-test=target]').exists()).to.be.false;
  });

  it('selects a space on the map or in the strip', async () => {
    const wrapper = createWrapper();
    // 'm05' is on the Moon.
    await wrapper.setProps({selectableSpaces: new Set<SpaceId>(['03', '04', SpaceName.GANYMEDE_COLONY, 'm05'])});
    const targets = wrapper.findAll('[data-test=target]');
    expect(targets.map((target) => target.attributes('aria-label')))
      .deep.eq(['Select space A1', 'Select space A2', 'Ganymede Colony']);

    await targets[1].trigger('click');
    await targets[2].trigger('click');
    expect(wrapper.emitted('select')).deep.eq([['04'], [SpaceName.GANYMEDE_COLONY]]);

    for (const run of [
      {selectedSpace: '04', expected: ['false', 'true', 'false']},
      {selectedSpace: SpaceName.GANYMEDE_COLONY, expected: ['false', 'false', 'true']},
    ] as const) {
      await wrapper.setProps({selectedSpace: run.selectedSpace});
      expect(targets.map((target) => target.attributes('aria-pressed'))).deep.eq(run.expected);
    }
  });

  it('puts the target on its space', async () => {
    const wrapper = createWrapper();
    await wrapper.setProps({selectableSpaces: new Set<SpaceId>(['03'])});

    expect(wrapper.find('[data-test=target]').attributes('style')).eq(mapSpaces(wrapper)[0].attributes('style'));
  });

  it('translates the names of the spaces, but not their coordinates', async () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest({...plUi, 'A1': 'wrong'});
    const wrapper = createWrapper();
    await wrapper.setProps({selectableSpaces: new Set<SpaceId>(['03'])});

    expect(wrapper.find('[data-test=target]').attributes('aria-label')).eq('Wybierz pole A1');
  });

  it('highlights a space for three seconds', async () => {
    vi.useFakeTimers();
    const wrapper = createWrapper();
    const highlights = async () => {
      await wrapper.vm.$nextTick();
      return wrapper.findAll('[data-test=highlight]').map((highlight) => highlight.attributes('style'));
    };

    wrapper.vm.highlightSpace('03');
    vi.advanceTimersByTime(2000);
    wrapper.vm.highlightSpace('04');
    vi.advanceTimersByTime(2000);
    expect(await highlights()).deep.eq([mapSpaces(wrapper)[1].attributes('style')]);

    vi.advanceTimersByTime(1000);
    expect(await highlights()).is.empty;
  });

  it('shows the bonuses instead of the tiles', async () => {
    const wrapper = createWrapper();
    const toggle = wrapper.find('[data-test=toggle-tiles]');
    expect(toggle.text()).eq('Show bonuses');
    expect(wrapper.findComponent(BoardSpaceTile).exists()).to.be.true;

    await toggle.trigger('click');
    expect(toggle.text()).eq('Show tiles');
    expect(mapSpaces(wrapper).every((space) => space.props('tilesHidden'))).to.be.true;
    expect(wrapper.findComponent(BoardSpaceTile).exists()).to.be.false;
    expect(mapSpaces(wrapper)[0].attributes('title')).eq('A1');

    await toggle.trigger('click');
    expect(toggle.text()).eq('Show bonuses');
    expect(wrapper.findComponent(BoardSpaceTile).exists()).to.be.true;
    expect(mapSpaces(wrapper)[0].attributes('title')).is.undefined;
  });

  it('names the places on the map in tooltips', async () => {
    const wrapper = createWrapper();
    const titleOf = (a9: string) => mapSpaces(wrapper).find((space) => space.props('space').a9 === a9)?.attributes('title');
    expect(titleOf('D1')).eq('Pavonis Mons');
    expect(titleOf('E3')).eq('Noctis City');

    await wrapper.setProps({tilesHidden: true, selectableSpaces: new Set<SpaceId>(['21'])});
    expect(titleOf('D1')).eq('D1, Pavonis Mons');
    // The target covers the space, so it needs the name too.
    expect(wrapper.find('[data-test=target]').attributes('title')).eq('Select space D1, Pavonis Mons');
  });

  it('has no message at first', () => {
    expect(createWrapper().find('.mars-map-messages').text()).eq('');
  });

  it('keeps the prompt on screen', async () => {
    vi.useFakeTimers();
    const wrapper = createWrapper();
    await wrapper.setProps({prompt: 'Select space for city tile'});

    vi.advanceTimersByTime(60_000);
    await wrapper.vm.$nextTick();

    expect(wrapper.find('[data-test=message]').text()).eq('Select space for city tile');
  });

  it('names new tiles for 3.5 s', async () => {
    vi.useFakeTimers();
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest(plUi);
    const game = gameModel();
    const withTiles = (tiles: Partial<Record<SpaceId, TileType>>): GameModel => {
      return {...game, spaces: game.spaces.map((space) => ({...space, tileType: tiles[space.id]}))};
    };
    const wrapper = createWrapper(withTiles({}));
    const message = () => wrapper.find('[data-test=message]');

    await wrapper.setProps({game: withTiles({'03': TileType.OCEAN})});
    expect(message().text()).eq('Nowe na mapie: ocean A1');

    vi.advanceTimersByTime(3500);
    await wrapper.vm.$nextTick();
    expect(message().exists()).to.be.false;

    // Nothing new, and then one tile less, as after undo.
    await wrapper.setProps({game: withTiles({'03': TileType.OCEAN})});
    await wrapper.setProps({game: withTiles({})});
    expect(message().exists()).to.be.false;

    await wrapper.setProps({game: withTiles({'03': TileType.GREENERY, '04': TileType.CITY})});
    expect(message().text()).eq('Nowe na mapie: zieleń A1, miasto A2');

    // A tile on top of another, and a city that is not on Mars.
    await wrapper.setProps({game: withTiles({'03': TileType.CITY, '04': TileType.CITY})});
    expect(message().text()).eq('Nowe na mapie: miasto A1');
    await wrapper.setProps({
      game: withTiles({'03': TileType.CITY, '04': TileType.CITY, [SpaceName.GANYMEDE_COLONY]: TileType.CITY}),
    });
    expect(message().text()).eq('Nowe na mapie: miasto');
  });

  it('says that Mars is terraformed', async () => {
    const wrapper = createWrapper();
    expect(wrapper.find('[data-test=terraformed]').exists()).to.be.false;

    await wrapper.setProps({game: {...gameModel(), isTerraformed: true}});

    expect(wrapper.find('[data-test=terraformed]').text()).eq('Mars is Terraformed!');
  });

  for (const run of [
    {hours: undefined, expected: false},
    {hours: 47, expected: true},
    {hours: 49, expected: false},
  ]) {
    it('warns only shortly before the game is purged ' + JSON.stringify(run), () => {
      const expectedPurgeTimeMs = run.hours === undefined ? 0 : Date.now() + run.hours * 3_600_000;

      expect(createWrapper({...gameModel(), expectedPurgeTimeMs}).findComponent(PurgeWarning).exists()).eq(run.expected);
    });
  }
});
