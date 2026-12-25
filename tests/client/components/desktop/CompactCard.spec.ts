import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {vi} from 'vitest';
import {nextTick} from 'vue';
import {byType, getCards} from '@/client/cards/ClientCardManifest';
import CompactCard from '@/client/components/desktop/CompactCard.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {CardName} from '@/common/cards/CardName';
import {CardType} from '@/common/cards/CardType';
import {Tag} from '@/common/cards/Tag';
import {CardModel} from '@/common/models/CardModel';
import baseCardsPl from '@/locales/pl/base_cards.json';
import gameEndPl from '@/locales/pl/game_end.json';
import uiPl from '@/locales/pl/ui.json';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';

describe('CompactCard', () => {
  useFakeLocalStorage();

  /** Reports a new size of the effects. */
  let resize: () => void;

  beforeEach(() => {
    PreferencesManager.resetForTest();
    setTranslationsForTest(undefined);
    // jsdom has no layout, so it has no `ResizeObserver` either.
    vi.stubGlobal('ResizeObserver', class {
      public constructor(callback: () => void) {
        resize = callback;
      }
      public observe() {}
      public disconnect() {}
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    global.localStorage.clear();
    PreferencesManager.resetForTest();
    setTranslationsForTest(undefined);
  });

  type Props = {playable?: boolean, selected?: boolean, folded?: boolean};

  function createWrapper(card: CardModel, props: Props = {}) {
    return mount(CompactCard, {...globalConfig, props: {card, ...props}});
  }

  type Wrapper = ReturnType<typeof createWrapper>;

  /** The text of `part`, or `undefined` when it is not there. */
  function textOf(wrapper: Wrapper, part: string): string | undefined {
    const element = wrapper.find(`[data-test=${part}]`);
    return element.exists() ? element.text() : undefined;
  }

  function tagsOf(wrapper: Wrapper): Array<string | undefined> {
    return wrapper.findAll('[data-test=tag]').map((tag) => tag.attributes('src'));
  }

  it('shows cost, tags, name, effects and points', () => {
    const wrapper = createWrapper({name: CardName.TECTONIC_STRESS_POWER, calculatedCost: 18}, {playable: true});

    expect(textOf(wrapper, 'cost')).eq('18');
    expect(textOf(wrapper, 'base-cost')).is.undefined;
    expect(tagsOf(wrapper)).deep.eq(['assets/tags/power.png', 'assets/tags/building.png']);
    expect(textOf(wrapper, 'name')).eq('Tectonic Stress Power');
    expect(wrapper.findAll('[data-test=effects] .card-resource-energy')).has.length(3);
    expect(wrapper.find('[data-test=points] .card-points').text()).eq('1');
    expect(textOf(wrapper, 'status')).eq('Playable');
    expect(wrapper.attributes('aria-label')).eq('Tectonic Stress Power, 18 M€, 1 VP, Playable');
  });

  for (const run of [
    {name: 'discount', hideDiscount: false, calculatedCost: 16, expected: {cost: '16', baseCost: '18'}},
    {name: 'hidden discount', hideDiscount: true, calculatedCost: 16, expected: {cost: '18', baseCost: undefined}},
    {name: 'free', hideDiscount: false, calculatedCost: 0, expected: {cost: '0', baseCost: '18'}},
    {name: 'unknown cost', hideDiscount: false, calculatedCost: undefined, expected: {cost: '18', baseCost: undefined}},
  ]) {
    it('shows the cost: ' + run.name, () => {
      PreferencesManager.INSTANCE.set('hide_discount_on_cards', run.hideDiscount);
      const wrapper = createWrapper({name: CardName.TECTONIC_STRESS_POWER, calculatedCost: run.calculatedCost});

      expect(textOf(wrapper, 'cost')).eq(run.expected.cost);
      expect(textOf(wrapper, 'base-cost')).eq(run.expected.baseCost);
    });
  }

  for (const run of [
    {playable: true, expected: 'Playable'},
    {playable: false, expected: 'Cannot be played'},
    {playable: undefined, expected: ''},
  ]) {
    it('shows whether the card can be played: ' + run.playable, () => {
      const wrapper = createWrapper({name: CardName.COMET}, {playable: run.playable});

      expect(textOf(wrapper, 'status')).eq(run.expected);
      expect(wrapper.find('.desktop-card-blocked').exists()).eq(run.playable === false);
    });
  }

  it('shows what a card without a cost is', () => {
    expect(textOf(createWrapper({name: CardName.DONATION}), 'cost')).eq('Prelude');
    expect(textOf(createWrapper({name: CardName.KAREN}), 'cost')).eq('CEO');
  });

  it('marks events and replaces the clone tag', () => {
    expect(tagsOf(createWrapper({name: CardName.COMET}))).deep.eq(['assets/tags/space.png', 'assets/tags/event.png']);
    expect(tagsOf(createWrapper({name: CardName.LOBBY_HALLS, cloneTag: Tag.EARTH}))).includes('assets/tags/earth.png');
  });

  it('shows points that depend on something with the badge of the full card', () => {
    const wrapper = createWrapper({name: CardName.SECURITY_FLEET});

    expect(wrapper.find('[data-test=points] .card-points').text()).eq('1/');
  });

  it('shows nothing extra for a card without points', () => {
    expect(createWrapper({name: CardName.ALGAE}).find('.card-points').exists()).is.false;
    expect(createWrapper({name: CardName.ALGAE}, {folded: true}).find('.card-points').exists()).is.false;
  });

  it('shows only the cost, the name and the points when folded', () => {
    const wrapper = createWrapper({name: CardName.TECTONIC_STRESS_POWER, calculatedCost: 16}, {playable: true, folded: true});

    expect(textOf(wrapper, 'cost')).eq('16');
    expect(textOf(wrapper, 'name')).eq('Tectonic Stress Power');
    expect(textOf(wrapper, 'points')).eq('1');
    expect(textOf(wrapper, 'status')).is.undefined;
    expect(tagsOf(wrapper)).is.empty;
    expect(wrapper.find<HTMLElement>('[data-test=effects]').element.style.display).eq('none');
  });

  it('shows the requirements, except when folded', async () => {
    const wrapper = createWrapper({name: CardName.SEARCH_FOR_LIFE});
    expect(wrapper.find('[data-test=requirements] .card-requirements').text()).to.contain('6');

    await wrapper.setProps({folded: true});
    expect(wrapper.find('[data-test=requirements]').exists()).to.be.false;
    expect(createWrapper({name: CardName.MINE}).find('[data-test=requirements]').exists()).to.be.false;
  });

  it('has a strip in the colour of its type', () => {
    expect(createWrapper({name: CardName.SEARCH_FOR_LIFE}).find('[data-test=stripe]').classes()).to.contain('background-color-active');
    expect(createWrapper({name: CardName.MINE}).find('[data-test=stripe]').classes()).to.contain('background-color-automated');
  });

  it('can be selected', async () => {
    const wrapper = createWrapper({name: CardName.COMET});
    expect(wrapper.attributes('aria-pressed')).eq('false');

    await wrapper.trigger('click');
    expect(wrapper.emitted('select')).has.length(1);

    await wrapper.setProps({selected: true});
    expect(wrapper.attributes('aria-pressed')).eq('true');
  });

  // The box is 142 x 71 pixels, which is full size.
  for (const run of [
    {name: 'at full size', symbols: {width: 100, height: 60}, expected: {scale: 1, hint: undefined}},
    {name: 'smaller', symbols: {width: 160, height: 60}, expected: {scale: .86, hint: undefined}},
    {name: 'smaller, side by side', symbols: {width: 80, height: 90, heightWhenWide: 60}, expected: {scale: .9, hint: undefined}},
    {name: 'not when they are too wide to read', symbols: {width: 220, height: 60}, expected: {scale: undefined, hint: 'See the details'}},
    {name: 'not when they are too high to read', symbols: {width: 100, height: 120}, expected: {scale: undefined, hint: 'See the details'}},
    {name: 'not when there are none', symbols: {width: 0, height: 0}, expected: {scale: undefined, hint: 'See the details'}},
  ]) {
    it('shows the symbols ' + run.name, async () => {
      const wrapper = createWrapper({name: CardName.COMET});
      const box = wrapper.find('[data-test=effects]').element;
      const symbols = wrapper.find<HTMLElement>('.desktop-card-symbols').element;
      const {width, height, heightWhenWide} = {heightWhenWide: run.symbols.height, ...run.symbols};
      Object.defineProperties(box, {clientWidth: {value: 142}, clientHeight: {value: 71}});
      Object.defineProperties(symbols, {
        scrollWidth: {get: () => Math.max(width, parseInt(symbols.style.width))},
        scrollHeight: {get: () => parseInt(symbols.style.width) >= 155 ? heightWhenWide : height},
      });

      resize();
      await nextTick();

      expect(textOf(wrapper, 'hint')).eq(run.expected.hint);
      expect(wrapper.find('.desktop-card-effects--dense').exists()).eq(run.expected.hint !== undefined);
      if (run.expected.scale !== undefined) {
        expect(parseFloat(symbols.style.getPropertyValue('--scale'))).closeTo(run.expected.scale, .01);
      }
    });
  }

  for (const type of [CardType.AUTOMATED, CardType.ACTIVE, CardType.EVENT, CardType.PRELUDE, CardType.CEO]) {
    it('renders every card of type ' + type, () => {
      for (const {name} of getCards(byType(type))) {
        const wrapper = createWrapper({name});
        expect(textOf(wrapper, 'cost'), name).is.not.empty;
        expect(textOf(wrapper, 'name'), name).is.not.empty;
        wrapper.unmount();
      }
    });
  }

  it('is translated', () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest({...baseCardsPl, ...gameEndPl, ...uiPl});
    const wrapper = createWrapper({name: CardName.TECTONIC_STRESS_POWER}, {playable: false});

    expect(textOf(wrapper, 'name')).eq(baseCardsPl['Tectonic Stress Power']);
    expect(wrapper.find('[data-test=points]').attributes('title')).eq('1 PZ');
    expect(textOf(wrapper, 'status')).eq('Nie można zagrać');
  });
});
