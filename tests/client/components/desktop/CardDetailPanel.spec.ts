import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import SelectProjectCardToPlay from '@/client/components/SelectProjectCardToPlay.vue';
import CardDetailPanel from '@/client/components/desktop/CardDetailPanel.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {CardName} from '@/common/cards/CardName';
import {InputResponse} from '@/common/inputs/InputResponse';
import {Payment} from '@/common/inputs/Payment';
import {CardModel} from '@/common/models/CardModel';
import {PlayerInputModel, SelectProjectCardToPlayModel} from '@/common/models/PlayerInputModel';
import {PlayerViewModel, PublicPlayerModel} from '@/common/models/PlayerModel';
import {Units} from '@/common/Units';
import baseCardsPl from '@/locales/pl/base_cards.json';
import gameEndPl from '@/locales/pl/game_end.json';
import logPl from '@/locales/pl/log_messages.json';
import turmoilPl from '@/locales/pl/turmoil.json';
import uiPl from '@/locales/pl/ui.json';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import {PaymentTester} from '../PaymentTester';
import ownTurn from './fixtures/own-turn.json';
import placement from './fixtures/placement.json';
import rivalsTurn from './fixtures/rivals-turn.json';

const PASS: PlayerInputModel = {type: 'option', title: 'Pass for this generation', buttonLabel: 'Pass'};

describe('CardDetailPanel', () => {
  useFakeLocalStorage();

  beforeEach(() => {
    PreferencesManager.resetForTest();
    PreferencesManager.INSTANCE.set('show_alerts', false);
    setTranslationsForTest(undefined);
  });
  afterEach(() => {
    global.localStorage.clear();
    PreferencesManager.resetForTest();
    setTranslationsForTest(undefined);
    vi.restoreAllMocks();
  });

  /** The action that plays `card`, which is not the first card it offers. */
  function playCard(card: CardModel, input?: Partial<SelectProjectCardToPlayModel>): SelectProjectCardToPlayModel {
    return {
      type: 'projectCard',
      title: 'Play project card',
      buttonLabel: 'Play card',
      cards: [{name: CardName.MICRO_MILLS, calculatedCost: 3}, card],
      paymentOptions: {},
      floaters: 0,
      graphene: 0,
      kuiperAsteroids: 0,
      lunaArchivesScience: 0,
      microbes: 0,
      seeds: 0,
      auroraiData: 0,
      spireScience: 0,
      ...input,
    };
  }

  /** The recorded own turn with only `card` in the hand, which can be played with `input`. */
  function view(card: CardModel, input?: SelectProjectCardToPlayModel, player?: Partial<PublicPlayerModel>): PlayerViewModel {
    const playerView = structuredClone(ownTurn) as unknown as PlayerViewModel;
    Object.assign(playerView.thisPlayer, {megacredits: 50, steel: 0, titanium: 0, heat: 0, plants: 0, tableau: []}, player);
    playerView.cardsInHand = [card];
    if (playerView.waitingFor?.type === 'or') {
      playerView.waitingFor.options = input === undefined ? [PASS] : [PASS, input];
    }
    return playerView;
  }

  function createWrapper(playerView: PlayerViewModel, card: CardModel = playerView.cardsInHand[0]) {
    return mount(CardDetailPanel, {...globalConfig, props: {playerView, card}, attachTo: document.body});
  }

  type Wrapper = ReturnType<typeof createWrapper>;

  /** The text of `part`, or `undefined` when it is not there. */
  function textOf(wrapper: Wrapper, part: string): string | undefined {
    const element = wrapper.find(`[data-test=${part}]`);
    return element.exists() ? element.text() : undefined;
  }

  it('shows everything about a card', () => {
    const wrapper = createWrapper(view({name: CardName.TECTONIC_STRESS_POWER, calculatedCost: 16}));

    expect(textOf(wrapper, 'facts')).eq('Cost 16 M€ instead of 18, 1 VP');
    expect(textOf(wrapper, 'description')).eq('Requires 2 science tags. Increase your energy production 3 steps.');
    expect(wrapper.findAll('[data-test=tag]').map((tag) => tag.attributes('alt'))).deep.eq(['power', 'building']);
    expect(wrapper.find('[data-test=effects] .card-requirements').exists()).is.true;
    expect(wrapper.findAll('[data-test=effects] .card-resource-energy')).has.length(3);
    expect(textOf(wrapper, 'points')).is.undefined;
    expect(textOf(wrapper, 'help')).is.undefined;
  });

  it('has a badge for points that depend on something', () => {
    const wrapper = createWrapper(view({name: CardName.ANTS, calculatedCost: 9}));

    expect(textOf(wrapper, 'facts')).eq('Cost 9 M€');
    expect(textOf(wrapper, 'points')).is.not.undefined;
    expect(textOf(wrapper, 'effects')).contains('Remove 1 microbe from any card');
  });

  it('has the help of the full card', () => {
    expect(textOf(createWrapper(view({name: CardName.ROBOTIC_WORKFORCE})), 'help')).contains('More about this card');
  });

  const paymentRuns: ReadonlyArray<{
    name: string,
    card: CardModel,
    player?: Partial<PublicPlayerModel>,
    input?: Partial<SelectProjectCardToPlayModel>,
    /** What to change before paying. */
    change?: (tester: PaymentTester) => Promise<void>,
    expected: Partial<Payment>,
  }> = [
    {
      name: 'only M€',
      card: {name: CardName.BIRDS, calculatedCost: 10},
      player: {steel: 5, titanium: 5, heat: 5},
      expected: {megacredits: 10},
    },
    {
      name: 'nothing',
      card: {name: CardName.BIRDS, calculatedCost: 0},
      expected: {},
    },
    {
      name: 'steel',
      card: {name: CardName.REGO_PLASTICS, calculatedCost: 10},
      player: {steel: 4, steelValue: 2},
      expected: {steel: 4, megacredits: 2},
    },
    {
      name: 'less steel',
      card: {name: CardName.REGO_PLASTICS, calculatedCost: 10},
      player: {steel: 4, steelValue: 2},
      change: (tester) => tester.clickMinus('steel'),
      expected: {steel: 3, megacredits: 4},
    },
    {
      name: 'steel that the card needs itself',
      card: {name: CardName.LUNA_TRAIN_STATION, calculatedCost: 20, reserveUnits: Units.of({steel: 2})},
      player: {steel: 4, steelValue: 2},
      expected: {steel: 2, megacredits: 16},
    },
    {
      name: 'titanium',
      card: {name: CardName.SOLAR_WIND_POWER, calculatedCost: 11},
      player: {titanium: 4, titaniumValue: 3},
      expected: {titanium: 3, megacredits: 2},
    },
    {
      name: 'steel and titanium',
      card: {name: CardName.SPACE_ELEVATOR, calculatedCost: 27},
      player: {steel: 4, steelValue: 2, titanium: 3, titaniumValue: 3},
      expected: {steel: 4, titanium: 3, megacredits: 10},
    },
    {
      name: 'titanium as M€',
      card: {name: CardName.BIRDS, calculatedCost: 10},
      player: {titanium: 2, titaniumValue: 4},
      input: {paymentOptions: {lunaTradeFederationTitanium: true}},
      change: (tester) => tester.clickMax('titanium'),
      expected: {titanium: 2, megacredits: 4},
    },
    {
      name: 'heat',
      card: {name: CardName.BIRDS, calculatedCost: 10},
      player: {heat: 4},
      input: {paymentOptions: {heat: true}},
      change: (tester) => tester.clickMax('heat'),
      expected: {heat: 4, megacredits: 6},
    },
    {
      name: 'heat for too few M€',
      card: {name: CardName.BIRDS, calculatedCost: 10},
      player: {heat: 4, megacredits: 7},
      input: {paymentOptions: {heat: true}},
      expected: {heat: 3, megacredits: 7},
    },
    {
      name: 'plants',
      card: {name: CardName.REGO_PLASTICS, calculatedCost: 10},
      player: {plants: 2},
      input: {paymentOptions: {plants: true}},
      change: (tester) => tester.clickMax('plants'),
      expected: {plants: 2, megacredits: 4},
    },
    {
      name: 'microbes',
      card: {name: CardName.MOSS, calculatedCost: 10},
      input: {microbes: 4},
      expected: {microbes: 4, megacredits: 2},
    },
    {
      name: 'floaters',
      card: {name: CardName.FORCED_PRECIPITATION, calculatedCost: 10},
      input: {floaters: 4},
      expected: {floaters: 3, megacredits: 1},
    },
    {
      name: 'floaters, one of which the card needs itself',
      card: {name: CardName.STRATOSPHERIC_BIRDS, calculatedCost: 12},
      input: {floaters: 3},
      expected: {floaters: 2, megacredits: 6},
    },
    {
      name: 'science',
      card: {name: CardName.ARISTARCHUS_ROAD_NETWORK, calculatedCost: 15},
      input: {lunaArchivesScience: 10},
      expected: {lunaArchivesScience: 10, megacredits: 5},
    },
    {
      name: 'seeds',
      card: {name: CardName.ARCTIC_ALGAE, calculatedCost: 12},
      input: {seeds: 3},
      expected: {seeds: 2, megacredits: 2},
    },
    {
      name: 'graphene',
      card: {name: CardName.ASTEROID_MINING, calculatedCost: 30},
      input: {graphene: 7},
      expected: {graphene: 7, megacredits: 2},
    },
  ];
  for (const run of paymentRuns) {
    it('pays with the same answer as the original form: ' + run.name, async () => {
      const input = playCard(run.card, run.input);
      const playerView = view(run.card, input, run.player);

      const originalAnswers: Array<InputResponse> = [];
      const original = mount(SelectProjectCardToPlay, {
        ...globalConfig,
        props: {
          playerView,
          playerinput: input,
          onsave: (response) => originalAnswers.push(response),
          showsave: true,
          showtitle: false,
        },
      });
      await original.find(`input[value="${run.card.name}"]`).setValue(true);

      const wrapper = createWrapper(playerView);
      for (const form of [original, wrapper]) {
        const tester = new PaymentTester(form);
        await tester.nextTick();
        await run.change?.(tester);
        await tester.clickSave();
      }

      const response = {type: 'projectCard', card: run.card.name, payment: Payment.of(run.expected)};
      expect(originalAnswers).deep.eq([response]);
      expect(wrapper.emitted('respond')).deep.eq([[{type: 'or', index: 1, response}]]);
    });
  }

  it('does not send a payment that is too low', async () => {
    const card = {name: CardName.BIRDS, calculatedCost: 10};
    const wrapper = createWrapper(view(card, playCard(card)));
    const tester = new PaymentTester(wrapper);

    await tester.clickMinus('megacredits');
    await tester.clickSave();

    expect(wrapper.emitted('respond')).is.undefined;
    expect(textOf(wrapper, 'payment')).contains('Haven\'t spent enough');
  });

  it('shows the warnings of the card with the payment', () => {
    const card: CardModel = {name: CardName.BIRDS, calculatedCost: 10};
    const offered: CardModel = {...card, warnings: ['maxoxygen'], additionalProjectCosts: {redsCost: 3}};

    expect(textOf(createWrapper(view(card, playCard(offered))), 'payment'))
      .contains('the oxygen level is already at its goal')
      .and.contains('will cost 3 M€ more');
  });

  it('starts the payment again only for a new prompt', async () => {
    const card = {name: CardName.REGO_PLASTICS, calculatedCost: 10};
    const wrapper = createWrapper(view(card, playCard(card), {steel: 4, steelValue: 2}));
    const tester = new PaymentTester(wrapper);
    await tester.clickMinus('steel');

    await wrapper.setProps({playerView: view(card, playCard(card), {steel: 4, steelValue: 2})});
    tester.expectPayment({steel: 3, megacredits: 4});

    await wrapper.setProps({playerView: {...view(card, playCard(card), {steel: 1, steelValue: 2}), requestId: 'new'}});
    tester.expectPayment({steel: 1, megacredits: 8});
  });

  const ANTS: CardModel = {name: CardName.ANTS, calculatedCost: 9};
  for (const run of [
    {name: 'no card can be played', playerView: view(ANTS), expected: 'Cannot be played'},
    {name: 'this card can\'t be played', playerView: view(ANTS, playCard({...ANTS, isDisabled: true})), expected: 'Cannot be played'},
    {name: 'a rival\'s turn', playerView: rivalsTurn as unknown as PlayerViewModel, expected: 'Not your turn'},
    {name: 'placing a tile', playerView: placement as unknown as PlayerViewModel, expected: 'Choose a space on the map first'},
  ]) {
    it('says why the card can\'t be played: ' + run.name, () => {
      const wrapper = createWrapper({...run.playerView, cardsInHand: [ANTS]});

      expect(textOf(wrapper, 'blocked')).eq(run.expected);
      expect(wrapper.find('[data-test=blocked]').attributes('disabled')).is.not.undefined;
      expect(wrapper.find('[data-test=payment]').exists()).is.false;
    });
  }

  for (const run of [
    {name: CardName.DONATION, expected: 'Prelude'},
    {name: CardName.HAL9000, expected: 'CEO'},
  ]) {
    it('only shows cards that are not projects ' + JSON.stringify(run), () => {
      const wrapper = createWrapper(view(ANTS), {name: run.name});

      expect(textOf(wrapper, 'facts')).eq(run.expected);
      expect(wrapper.find('[data-test=blocked]').exists()).is.false;
      expect(wrapper.find('[data-test=payment]').exists()).is.false;
    });
  }

  it('takes the focus only when nothing else has it', () => {
    const wrapper = createWrapper(view(ANTS));
    expect(document.activeElement).eq(wrapper.element);
    wrapper.unmount();

    const button = document.body.appendChild(document.createElement('button'));
    button.focus();
    createWrapper(view(ANTS));
    expect(document.activeElement).eq(button);
    button.remove();
  });

  it('is translated to Polish', async () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest({...baseCardsPl, ...gameEndPl, ...logPl, ...turmoilPl, ...uiPl});
    const log = vi.spyOn(console, 'log');
    const card: CardModel = {
      name: CardName.TECTONIC_STRESS_POWER,
      calculatedCost: 16,
      reserveUnits: Units.of({steel: 1}),
      additionalProjectCosts: {redsCost: 3},
    };

    const wrapper = createWrapper(view(card, playCard(card), {steel: 4, steelValue: 2}));
    const tester = new PaymentTester(wrapper);
    await tester.clickMinus('megacredits');
    await tester.clickSave();

    expect(textOf(wrapper, 'facts')).eq('Koszt 16 M€ zamiast 18, 1 PZ');
    expect(textOf(wrapper, 'payment'))
      .contains('Część stali jest zarezerwowana')
      .and.contains('bo rządzą Czerwoni')
      .and.contains('To za mało, aby zapłacić')
      .and.contains('Zagraj kartę');
    // On every update, `v-i18n` looks up its own Polish text again. With a value filled in, it doesn't know that text.
    const missing = log.mock.calls.map(([message]) => String(message))
      .filter((message) => message.includes('please translate') && !message.includes('Część stali'));
    expect(missing).is.empty;
  });
});
