import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import BuyCardsDialog from '@/client/components/desktop/BuyCardsDialog.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {CardName} from '@/common/cards/CardName';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {Message} from '@/common/logs/Message';
import {SelectCardModel} from '@/common/models/PlayerInputModel';
import {PlayerViewModel, PublicPlayerModel} from '@/common/models/PlayerModel';
import baseCardsPl from '@/locales/pl/base_cards.json';
import gameEndPl from '@/locales/pl/game_end.json';
import logPl from '@/locales/pl/log_messages.json';
import turmoilPl from '@/locales/pl/turmoil.json';
import uiPl from '@/locales/pl/ui.json';
import {pressEscape, useFakeDialog} from '../FakeDialog';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import buying from './fixtures/buying.json';

const UP_TO_TWO: Message = {message: 'Select up to ${0} card(s) to buy', data: [{type: LogMessageDataType.RAW_STRING, value: '2'}]};

describe('BuyCardsDialog', () => {
  useFakeDialog();
  useFakeLocalStorage();

  beforeEach(() => {
    PreferencesManager.resetForTest();
    setTranslationsForTest(undefined);
  });
  afterEach(() => {
    global.localStorage.clear();
    PreferencesManager.resetForTest();
    setTranslationsForTest(undefined);
    vi.restoreAllMocks();
  });

  /** The recorded prompt, which offers Land Claim, Greenhouses, Rotator Impacts and Water Splitting Plant. */
  function createWrapper(input?: Partial<SelectCardModel>, player?: Partial<PublicPlayerModel>) {
    const playerView = structuredClone(buying) as unknown as PlayerViewModel;
    Object.assign(playerView.thisPlayer, player);
    const prompt = {...playerView.waitingFor as SelectCardModel, ...input};
    return mount(BuyCardsDialog, {...globalConfig, props: {playerView, prompt}});
  }

  type Wrapper = ReturnType<typeof createWrapper>;

  function select(wrapper: Wrapper, name: CardName) {
    return wrapper.find(`[data-test="${name}"] [data-test=select]`);
  }

  function isDisabled(wrapper: Wrapper, name: CardName): boolean {
    return select(wrapper, name).attributes('disabled') !== undefined;
  }

  /** The text of `part`, or `undefined` when it is not there. */
  function textOf(wrapper: Wrapper, part: string): string | undefined {
    const element = wrapper.find(`[data-test=${part}]`);
    return element.exists() ? element.text() : undefined;
  }

  it('opens with every card and its price', () => {
    const wrapper = createWrapper();

    expect(wrapper.find('dialog').element.open).is.true;
    expect(wrapper.find('h2').text()).eq('Buy cards for generation 3');
    expect(textOf(wrapper, 'price')).eq('Each card costs 3 M€. You have 23 M€.');
    expect(textOf(wrapper, 'limit')).is.undefined;
    expect(wrapper.findAll('h3').map((title) => title.text()))
      .deep.eq(['Land Claim', 'Greenhouses', 'Rotator Impacts', 'Water Splitting Plant']);
    expect(wrapper.findAll('[data-test=select]').map((button) => button.text())).deep.eq(['3 M€', '3 M€', '3 M€', '3 M€']);
  });

  it('buys the chosen cards at the price of the player', async () => {
    const wrapper = createWrapper({}, {cardCost: 5});
    await select(wrapper, CardName.ROTATOR_IMPACTS).trigger('click');
    await select(wrapper, CardName.GREENHOUSES).trigger('click');
    await select(wrapper, CardName.LAND_CLAIM).trigger('click');
    await select(wrapper, CardName.GREENHOUSES).trigger('click');

    expect(select(wrapper, CardName.LAND_CLAIM).attributes('aria-pressed')).eq('true');
    expect(select(wrapper, CardName.LAND_CLAIM).text()).eq('Selected');
    expect(select(wrapper, CardName.GREENHOUSES).attributes('aria-pressed')).eq('false');
    expect(textOf(wrapper, 'buy')).eq('Buy 2 for 10 M€');
    expect(wrapper.emitted('respond')).is.undefined;

    await wrapper.find('[data-test=buy]').trigger('click');

    expect(wrapper.emitted('respond')).deep.eq([[{type: 'card', cards: [CardName.ROTATOR_IMPACTS, CardName.LAND_CLAIM]}]]);
  });

  it('opens at the usual width, and can be made wide', async () => {
    const wrapper = createWrapper();
    const isWide = () => wrapper.find('dialog').classes().includes('desktop-buy--wide');
    expect(isWide()).is.false;

    await wrapper.find('[data-test=expand-buy]').trigger('click');
    expect(isWide()).is.true;

    await wrapper.find('[data-test=expand-buy]').trigger('click');
    expect(isWide()).is.false;
  });

  it('buys none', async () => {
    const wrapper = createWrapper();
    expect(textOf(wrapper, 'buy')).eq('Buy none');

    await wrapper.find('[data-test=buy]').trigger('click');

    expect(wrapper.emitted('respond')).deep.eq([[{type: 'card', cards: []}]]);
  });

  it('does not let the player choose more than the maximum', async () => {
    const wrapper = createWrapper({max: 2, title: UP_TO_TWO});
    expect(textOf(wrapper, 'limit')).eq('Select up to 2 card(s) to buy');

    await select(wrapper, CardName.LAND_CLAIM).trigger('click');
    expect(isDisabled(wrapper, CardName.ROTATOR_IMPACTS)).is.false;
    await select(wrapper, CardName.GREENHOUSES).trigger('click');
    expect(isDisabled(wrapper, CardName.ROTATOR_IMPACTS)).is.true;
    expect(select(wrapper, CardName.ROTATOR_IMPACTS).attributes('title')).eq('Select up to 2 card(s) to buy');

    // The chosen ones can still be changed.
    expect(isDisabled(wrapper, CardName.LAND_CLAIM)).is.false;
    await select(wrapper, CardName.LAND_CLAIM).trigger('click');
    expect(isDisabled(wrapper, CardName.ROTATOR_IMPACTS)).is.false;
  });

  it('does not send less than the minimum', async () => {
    const wrapper = createWrapper({min: 1});
    const buy = wrapper.find('[data-test=buy]');
    expect(buy.attributes('disabled')).is.not.undefined;
    expect(buy.attributes('title')).eq('Not enough cards selected');

    await select(wrapper, CardName.LAND_CLAIM).trigger('click');

    expect(buy.attributes('disabled')).is.undefined;
  });

  it('explains why nothing can be bought, and still shows the cards', async () => {
    const wrapper = createWrapper({max: 0, title: 'You cannot afford any cards', buttonLabel: 'Ok'}, {megacredits: 2});

    expect(textOf(wrapper, 'price')).eq('Each card costs 3 M€. You have 2 M€.');
    expect(textOf(wrapper, 'limit')).eq('You cannot afford any cards');
    const buttons = wrapper.findAll('[data-test=select]');
    expect(buttons).has.length(4);
    expect(buttons.every((button) => button.attributes('disabled') !== undefined)).is.true;

    await wrapper.find('[data-test=buy]').trigger('click');
    expect(wrapper.emitted('respond')).deep.eq([[{type: 'card', cards: []}]]);
  });

  it('does not blame the player when the deck is empty', () => {
    const wrapper = createWrapper({cards: [], max: 0, title: 'You cannot afford any cards'});

    expect(textOf(wrapper, 'limit')).eq('There are no cards to buy.');
  });

  for (const run of [
    {name: 'Escape', close: async (wrapper: Wrapper) => pressEscape(wrapper.find('dialog').element)},
    {name: 'the close button', close: async (wrapper: Wrapper) => wrapper.find('[data-test=close-buy]').trigger('click')},
  ]) {
    it('sends nothing and keeps the choice when closed with ' + run.name, async () => {
      const wrapper = createWrapper();
      await select(wrapper, CardName.LAND_CLAIM).trigger('click');

      await run.close(wrapper);
      expect(wrapper.find('dialog').element.open).is.false;
      expect(wrapper.emitted('respond')).is.undefined;

      wrapper.vm.show();
      expect(wrapper.find('dialog').element.open).is.true;
      expect(textOf(wrapper, 'buy')).eq('Buy 1 for 3 M€');
    });
  }

  it('is translated to Polish', async () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest({...baseCardsPl, ...gameEndPl, ...logPl, ...turmoilPl, ...uiPl});
    const log = vi.spyOn(console, 'log');

    const wrapper = createWrapper({max: 2, title: UP_TO_TWO});
    expect(wrapper.find('h2').text()).eq('Kup karty na pokolenie 3');
    expect(textOf(wrapper, 'price')).eq('Każda karta kosztuje 3 M€. Masz 23 M€.');
    expect(textOf(wrapper, 'limit')).eq('Wybierz karty do kupienia (najwyżej 2)');
    expect(textOf(wrapper, 'buy')).eq('Nie kupuj żadnej');

    await select(wrapper, CardName.LAND_CLAIM).trigger('click');
    await select(wrapper, CardName.GREENHOUSES).trigger('click');
    expect(textOf(wrapper, 'buy')).eq('Kup 2 za 6 M€');

    // Checks the text of this window. The texts of the cards have their own files.
    const missing = log.mock.calls.map(([message]) => String(message)).filter((message) => /please translate.*\b(buy|costs?|select)/i.test(message));
    expect(missing).is.empty;
  });
});
