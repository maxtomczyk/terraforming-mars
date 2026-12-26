import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach} from 'vitest';
import MapSpace from '@/client/components/desktop/MapSpace.vue';
import OffBoardStrip from '@/client/components/desktop/OffBoardStrip.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {SpaceName} from '@/common/boards/SpaceName';
import {SpaceType} from '@/common/boards/SpaceType';
import {SpaceModel} from '@/common/models/SpaceModel';
import {TileType} from '@/common/TileType';
import {SpaceId} from '@/common/Types';
import plBaseCards from '@/locales/pl/base_cards.json';
import plUi from '@/locales/pl/ui.json';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';

const ALL: ReadonlyArray<{id: SpaceId, expected: string}> = [
  {id: SpaceName.GANYMEDE_COLONY, expected: 'Ganymede Colony'},
  {id: SpaceName.PHOBOS_SPACE_HAVEN, expected: 'Phobos Space Haven'},
  {id: SpaceName.STANFORD_TORUS, expected: 'Stanford Torus'},
  {id: SpaceName.LUNA_METROPOLIS, expected: 'Luna Metropolis'},
  {id: SpaceName.DAWN_CITY, expected: 'Dawn City'},
  {id: SpaceName.STRATOPOLIS, expected: 'Stratopolis'},
  {id: SpaceName.MAXWELL_BASE, expected: 'Maxwell Base'},
  {id: SpaceName.CERES_SPACEPORT, expected: 'Ceres Spaceport'},
  {id: SpaceName.DYSON_SCREENS, expected: 'Dyson Screens'},
  {id: SpaceName.LUNAR_EMBASSY, expected: 'Lunar Embassy'},
  {id: SpaceName.VENERA_BASE, expected: 'Venera Base'},
];

describe('OffBoardStrip', () => {
  useFakeLocalStorage();

  beforeEach(() => {
    PreferencesManager.resetForTest();
    setTranslationsForTest(undefined);
  });
  afterEach(() => {
    global.localStorage.clear();
    PreferencesManager.resetForTest();
    setTranslationsForTest(undefined);
  });

  function spaceModel(id: SpaceId, overrides?: Partial<SpaceModel>): SpaceModel {
    return {id, spaceType: SpaceType.COLONY, bonus: [], ...overrides};
  }

  function createWrapper(spaces: ReadonlyArray<SpaceModel>, selectable?: ReadonlyArray<SpaceId>) {
    return mount(OffBoardStrip, {
      ...globalConfig,
      props: {spaces, aresExtension: false, selectableSpaces: selectable && new Set(selectable)},
    });
  }

  function namesOf(wrapper: ReturnType<typeof createWrapper>, selector = '[data-test=name]'): Array<string> {
    return wrapper.findAll(selector).map((name) => name.text());
  }

  for (const run of [
    {count: 0, expected: [0, 0]},
    {count: 1, expected: [1, 0]},
    {count: 2, expected: [1, 1]},
    {count: 7, expected: [4, 3]},
    {count: 11, expected: [6, 5]},
  ]) {
    it('divides the spaces between two corners ' + JSON.stringify(run), () => {
      const runs = ALL.slice(0, run.count);
      const wrapper = createWrapper(runs.map(({id}) => spaceModel(id)));

      expect(namesOf(wrapper)).deep.eq(runs.map(({expected}) => expected));
      expect(wrapper.findAll('ul').map((corner) => corner.findAll('li').length)).deep.eq(run.expected);
    });
  }

  it('shows a space it has no name for by its id', () => {
    expect(namesOf(createWrapper([spaceModel('c74')]))).deep.eq(['c74']);
  });

  it('shows the tile and its owner', () => {
    const space = spaceModel(SpaceName.PHOBOS_SPACE_HAVEN, {tileType: TileType.CITY, color: 'blue'});
    const mapSpace = createWrapper([space]).findComponent(MapSpace);

    expect(mapSpace.props()).deep.eq({space, aresExtension: false, tilesHidden: false, relief: undefined});
    expect(mapSpace.find('[data-test=tile]').exists()).to.be.true;
    expect(mapSpace.find('[data-test=owner]').exists()).to.be.true;
  });

  it('hides the tiles', async () => {
    const wrapper = createWrapper([spaceModel(SpaceName.PHOBOS_SPACE_HAVEN, {tileType: TileType.CITY, color: 'blue'})]);

    await wrapper.setProps({tilesHidden: true});

    expect(wrapper.find('[data-test=tile]').exists()).to.be.false;
  });

  it('has nothing to select without a choice', () => {
    expect(createWrapper(ALL.map(({id}) => spaceModel(id))).find('button').exists()).to.be.false;
  });

  it('selects only the spaces on offer', async () => {
    // '03' is on the map, so it is not in the strip.
    const wrapper = createWrapper(ALL.map(({id}) => spaceModel(id)), ['03', SpaceName.DAWN_CITY, SpaceName.VENERA_BASE]);
    const targets = wrapper.findAll('button');

    expect(targets.map((target) => target.attributes('aria-label'))).deep.eq(['Dawn City', 'Venera Base']);

    await targets[1].trigger('click');

    expect(wrapper.emitted('select')).deep.eq([[SpaceName.VENERA_BASE]]);

    await wrapper.setProps({selectedSpace: SpaceName.VENERA_BASE});

    expect(targets.map((target) => target.attributes('aria-pressed'))).deep.eq(['false', 'true']);
  });

  it('is translated', () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest({...plBaseCards, ...plUi});
    const wrapper = createWrapper([spaceModel(SpaceName.GANYMEDE_COLONY)], [SpaceName.GANYMEDE_COLONY]);

    expect(wrapper.attributes('aria-label')).eq('Pola poza mapą');
    expect(namesOf(wrapper)).deep.eq(['Kolonia na Ganimedesie']);
    expect(wrapper.find('button').attributes('aria-label')).eq('Kolonia na Ganimedesie');
  });
});
