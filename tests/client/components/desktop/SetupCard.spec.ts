import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {byType, getCards} from '@/client/cards/ClientCardManifest';
import SetupCard from '@/client/components/desktop/SetupCard.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {CardName} from '@/common/cards/CardName';
import {CardType} from '@/common/cards/CardType';
import {CardModel} from '@/common/models/CardModel';
import baseCardsPl from '@/locales/pl/base_cards.json';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';

describe('SetupCard', () => {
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

  function createWrapper(card: CardModel) {
    return mount(SetupCard, {...globalConfig, props: {card}});
  }

  function textsOf(wrapper: ReturnType<typeof createWrapper>, part: string): Array<string> {
    return wrapper.findAll(`[data-test=${part}]`).map((element) => element.text());
  }

  it('shows cost, tags, name, requirements, effects and texts of a project card', () => {
    const wrapper = createWrapper({name: CardName.ALGAE, calculatedCost: 10});

    expect(textsOf(wrapper, 'cost')).deep.eq(['10']);
    expect(textsOf(wrapper, 'name')).deep.eq(['Algae']);
    expect(textsOf(wrapper, 'money')).is.empty;
    expect(wrapper.findAll('[data-test=tag]').map((tag) => tag.attributes('alt'))).deep.eq(['plant']);
    expect(wrapper.find('[data-test=effects] .card-requirements').exists()).is.true;
    expect(wrapper.find('[data-test=effects] .card-resource-plant').exists()).is.true;
    expect(textsOf(wrapper, 'text').join(' ')).contains('Requires 5 ocean tiles.');
  });

  it('shows the money and the effect of a corporation', () => {
    const wrapper = createWrapper({name: CardName.THARSIS_REPUBLIC});

    expect(textsOf(wrapper, 'cost')).is.empty;
    expect(textsOf(wrapper, 'money')).deep.eq(['40 M€']);
    expect(textsOf(wrapper, 'text')).has.length(2);
  });

  it('marks a card with points, and only that', () => {
    expect(createWrapper({name: CardName.BIRDS}).find('.card-points').text()).eq('1/');
    expect(createWrapper({name: CardName.ASTEROID_MINING}).find('.card-points').text()).eq('2');
    expect(createWrapper({name: CardName.ALGAE}).find('.card-points').exists()).is.false;
  });

  it('is translated', () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest(baseCardsPl);

    expect(textsOf(createWrapper({name: CardName.ALGAE}), 'name')).deep.eq([baseCardsPl['Algae']]);
  });

  for (const type of [CardType.CORPORATION, CardType.PRELUDE, CardType.CEO, CardType.AUTOMATED, CardType.ACTIVE, CardType.EVENT]) {
    it('renders every card of type ' + type, () => {
      for (const {name} of getCards(byType(type))) {
        const wrapper = createWrapper({name});
        expect(textsOf(wrapper, 'name')[0], name).is.not.empty;
        wrapper.unmount();
      }
    });
  }
});
