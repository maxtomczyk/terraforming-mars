import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach} from 'vitest';
import ResourceColumn from '@/client/components/desktop/ResourceColumn.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {CardName} from '@/common/cards/CardName';
import {PublicPlayerModel} from '@/common/models/PlayerModel';
import {ALL_RESOURCES, Resource} from '@/common/Resource';
import pl from '@/locales/pl/ui.json';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import {fakePublicPlayerModel} from '../testHelpers';

describe('ResourceColumn', () => {
  useFakeLocalStorage();

  beforeEach(() => {
    PreferencesManager.resetForTest();
    PreferencesManager.INSTANCE.set('learner_mode', false);
  });
  afterEach(() => {
    setTranslationsForTest(undefined);
    global.localStorage.clear();
    PreferencesManager.resetForTest();
  });

  function createWrapper(overrides?: Partial<PublicPlayerModel>) {
    return mount(ResourceColumn, {...globalConfig, props: {player: fakePublicPlayerModel(overrides)}});
  }

  type Wrapper = ReturnType<typeof createWrapper>;

  /** The text of `part` in every row, or `undefined` in rows without it. */
  function texts(wrapper: Wrapper, part: string): Array<string | undefined> {
    return ALL_RESOURCES.map((type) => {
      const element = wrapper.find(`[data-test=${type}] [data-test=${part}]`);
      return element.exists() ? element.text() : undefined;
    });
  }

  /** The resources that have `part`, with its `alt` text. */
  function alts(wrapper: Wrapper, part: string): Partial<Record<Resource, string>> {
    return Object.fromEntries(ALL_RESOURCES.flatMap((type) => {
      const element = wrapper.find(`[data-test=${type}] [data-test=${part}]`);
      return element.exists() ? [[type, element.attributes('alt')]] : [];
    }));
  }

  it('shows amount, production and name of every resource', () => {
    const wrapper = createWrapper({
      megacredits: 34, steel: 3, titanium: 2, plants: 6, energy: 1, heat: 9,
      megacreditProduction: 12, steelProduction: 2, titaniumProduction: 1, plantProduction: 3, energyProduction: 0, heatProduction: 4,
    });

    expect(texts(wrapper, 'name')).deep.eq(['M€', 'Steel', 'Titanium', 'Plants', 'Energy', 'Heat']);
    expect(texts(wrapper, 'amount')).deep.eq(['34', '3', '2', '6', '1', '9']);
    expect(texts(wrapper, 'production')).deep.eq(['+12', '+2', '+1', '+3', '0', '+4']);
    expect(wrapper.find('[data-test=energy] img').attributes('src')).eq('assets/resources/power.png');
  });

  it('shows negative production with a minus sign', () => {
    expect(texts(createWrapper({megacreditProduction: -5}), 'production')[0]).eq('−5');
  });

  it('shows no shields when nothing is protected', () => {
    const wrapper = createWrapper();

    expect(alts(wrapper, 'protection')).deep.eq({});
    expect(alts(wrapper, 'production-protection')).deep.eq({});
  });

  it('shows what is protected', () => {
    const player = fakePublicPlayerModel();
    const wrapper = createWrapper({
      protectedResources: {...player.protectedResources, steel: 'on', plants: 'half'},
      protectedProduction: {...player.protectedProduction, steel: 'on', heat: 'on'},
    });

    expect(alts(wrapper, 'protection')).deep.eq({steel: 'Protected resources', plants: 'Half protected resources'});
    expect(alts(wrapper, 'production-protection')).deep.eq({steel: 'Protected production', heat: 'Protected production'});
  });

  for (const run of [
    {name: 'default values', learnerMode: false, steel: 2, titanium: 3, helion: false, expected: {}},
    {name: 'default values in learner mode', learnerMode: true, steel: 2, titanium: 3, helion: false, expected: {steel: '2 M€', titanium: '3 M€'}},
    {name: 'raised values', learnerMode: false, steel: 3, titanium: 5, helion: false, expected: {steel: '3 M€', titanium: '5 M€'}},
    {name: 'heat as M€', learnerMode: false, steel: 2, titanium: 3, helion: true, expected: {heat: '1 M€'}},
  ]) {
    it('shows what resources are worth: ' + run.name, () => {
      PreferencesManager.INSTANCE.set('learner_mode', run.learnerMode);
      const wrapper = createWrapper({
        steelValue: run.steel,
        titaniumValue: run.titanium,
        tableau: run.helion ? [{name: CardName.HELION}] : [],
      });

      const values = texts(wrapper, 'value');
      const shown = ALL_RESOURCES.map((type, index) => [type, values[index]]).filter(([, value]) => value !== undefined);
      expect(Object.fromEntries(shown)).deep.eq(run.expected);
    });
  }

  it('is translated', () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest(pl);
    const player = fakePublicPlayerModel();
    const wrapper = createWrapper({
      steelValue: 3,
      protectedResources: {...player.protectedResources, steel: 'on', plants: 'half'},
      protectedProduction: {...player.protectedProduction, steel: 'on'},
    });

    expect(wrapper.attributes('aria-label')).eq('Zasoby i produkcja');
    expect(texts(wrapper, 'name')).deep.eq(['M€', 'Stal', 'Tytan', 'Rośliny', 'Energia', 'Ciepło']);
    expect(wrapper.find('[data-test=value]').attributes('title')).eq('Wartość jednostki: 3 M€');
    expect(alts(wrapper, 'protection')).deep.eq({steel: 'Chronione zasoby', plants: 'Zasoby chronione w połowie'});
    expect(alts(wrapper, 'production-protection')).deep.eq({steel: 'Chroniona produkcja'});
  });
});
