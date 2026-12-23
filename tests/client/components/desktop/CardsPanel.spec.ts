import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {nextTick} from 'vue';
import Card from '@/client/components/card/Card.vue';
import CardsPanel from '@/client/components/desktop/CardsPanel.vue';
import {HandOrder} from '@/client/components/desktop/HandOrder';
import UndergroundTokens from '@/client/components/underworld/UndergroundTokens.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {CardOrderStorage} from '@/client/utils/CardOrderStorage';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {CardName} from '@/common/cards/CardName';
import {CardModel} from '@/common/models/CardModel';
import {PlayerViewModel, PublicPlayerModel} from '@/common/models/PlayerModel';
import uiPl from '@/locales/pl/ui.json';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import {fakeGameModel, fakePlayerViewModel, fakePublicPlayerModel} from '../testHelpers';
import ownTurn from './fixtures/own-turn.json';

describe('CardsPanel', () => {
  useFakeLocalStorage();

  beforeEach(() => {
    PreferencesManager.resetForTest();
    setTranslationsForTest(undefined);
  });
  afterEach(() => {
    PreferencesManager.resetForTest();
    setTranslationsForTest(undefined);
  });

  /** One card of every kind, in the order they were played. */
  const TABLEAU: ReadonlyArray<CardModel> = [
    {name: CardName.UNITED_NATIONS_MARS_INITIATIVE},
    {name: CardName.THARSIS_REPUBLIC},
    {name: CardName.DONATION},
    {name: CardName.ALGAE},
    {name: CardName.COMET},
    {name: CardName.EARTH_CATAPULT},
    {name: CardName.ANTS, resources: 3},
    {name: CardName.HAL9000},
  ];
  const HAND: ReadonlyArray<CardModel> = [
    {name: CardName.DONATION},
    {name: CardName.HAL9000},
    {name: CardName.ANTS, calculatedCost: 7},
  ];

  function viewOf(player: Partial<PublicPlayerModel>): PlayerViewModel {
    const thisPlayer = {...fakePublicPlayerModel(), ...player};
    return fakePlayerViewModel({id: 'p-cards', thisPlayer, game: fakeGameModel({deckSize: 182, discardPileSize: 24})});
  }

  function createWrapper(playerView: PlayerViewModel, cards: ReadonlyArray<CardModel> = []) {
    return mount(CardsPanel, {
      ...globalConfig,
      props: {playerView, cards, order: new HandOrder(playerView.id)},
      attachTo: document.body,
    });
  }

  type Wrapper = ReturnType<typeof createWrapper>;

  const row = (wrapper: Wrapper, name: CardName) => wrapper.find<HTMLElement>(`[data-test="${name}"]`);
  const button = (wrapper: Wrapper, name: CardName) => row(wrapper, name).find('[data-test=button]');

  function namesOf(wrapper: Wrapper): Array<string | undefined> {
    return wrapper.findAll('.desktop-item').map((item) => item.attributes('data-test'));
  }

  function factsOf(wrapper: Wrapper, name: CardName): Array<string> {
    return row(wrapper, name).findAll('[data-test=fact]').map((fact) => fact.text());
  }

  async function createPlayed(player: Partial<PublicPlayerModel>): Promise<Wrapper> {
    const wrapper = createWrapper(viewOf(player));
    await wrapper.find('[data-test=section-played]').trigger('click');
    return wrapper;
  }

  it('lists the hand first', async () => {
    const wrapper = createWrapper(viewOf({tableau: TABLEAU}), HAND);

    expect(namesOf(wrapper)).deep.eq(HAND.map((card) => card.name));
    expect(HAND.map((card) => button(wrapper, card.name).text())).deep.eq(['Prelude', 'CEO', '7 M€']);
    expect(row(wrapper, CardName.ANTS).text()).contains('Remove 1 microbe').and.contains('Requires 4% oxygen');
    expect(wrapper.find('[data-test=filter-all]').exists()).is.false;
  });

  it('opens a card of the hand', async () => {
    const wrapper = createWrapper(viewOf({}), HAND);

    await button(wrapper, CardName.HAL9000).trigger('click');
    expect(wrapper.emitted('select')).deep.eq([[CardName.HAL9000]]);

    await wrapper.setProps({selected: CardName.HAL9000});
    expect(HAND.map((card) => button(wrapper, card.name).attributes('aria-pressed'))).deep.eq(['false', 'true', 'false']);
  });

  it('marks the cards that cannot be played', () => {
    const playerView = structuredClone(ownTurn) as unknown as PlayerViewModel;
    const wrapper = createWrapper(playerView, [{name: CardName.DONATION}, ...playerView.cardsInHand]);

    const blocked = wrapper.findAll('.desktop-item')
      .filter((item) => item.find('[data-test=blocked]').exists())
      .map((item) => item.attributes('data-test'));

    expect(blocked).has.members([CardName.LOCAL_HEAT_TRAPPING, CardName.VENUS_GOVERNOR, CardName.CARETAKER_CONTRACT]);
  });

  it('moves a card with the buttons, which keep the focus', async () => {
    const wrapper = createWrapper(viewOf({}), HAND);
    const mover = (name: CardName, key: string) => row(wrapper, name).find<HTMLButtonElement>(`[data-test=${key}]`);
    expect(mover(CardName.DONATION, 'move-up').element.disabled).is.true;
    expect(mover(CardName.ANTS, 'move-down').element.disabled).is.true;

    mover(CardName.ANTS, 'move-up').element.focus();
    await mover(CardName.ANTS, 'move-up').trigger('click');
    await nextTick();
    expect(namesOf(wrapper)).deep.eq([CardName.DONATION, CardName.ANTS, CardName.HAL9000]);
    expect(document.activeElement === mover(CardName.ANTS, 'move-up').element).is.true;

    // At the top, only the other button is left.
    await mover(CardName.ANTS, 'move-up').trigger('click');
    await nextTick();
    expect(namesOf(wrapper)).deep.eq([CardName.ANTS, CardName.DONATION, CardName.HAL9000]);
    expect(document.activeElement === mover(CardName.ANTS, 'move-down').element).is.true;

    expect(CardOrderStorage.getCardOrder('p-cards')).deep.eq({[CardName.ANTS]: 1, [CardName.DONATION]: 2, [CardName.HAL9000]: 3});
  });

  it('has nothing to move with one card', () => {
    const wrapper = createWrapper(viewOf({}), [{name: CardName.ANTS}]);

    expect(wrapper.find('[data-test=move-up]').exists()).is.false;
    expect(row(wrapper, CardName.ANTS).attributes('draggable')).eq('false');
  });

  for (const run of [
    {dragged: CardName.DONATION, target: CardName.ANTS, clientY: 80, expected: [CardName.HAL9000, CardName.ANTS, CardName.DONATION]},
    {dragged: CardName.DONATION, target: CardName.ANTS, clientY: 20, expected: [CardName.HAL9000, CardName.DONATION, CardName.ANTS]},
    {dragged: CardName.ANTS, target: CardName.DONATION, clientY: 20, expected: [CardName.ANTS, CardName.DONATION, CardName.HAL9000]},
    {dragged: CardName.ANTS, target: CardName.ANTS, clientY: 20, expected: [CardName.DONATION, CardName.HAL9000, CardName.ANTS]},
    {dragged: undefined, target: CardName.ANTS, clientY: 20, expected: [CardName.DONATION, CardName.HAL9000, CardName.ANTS]},
  ]) {
    it('moves a card by dragging it ' + JSON.stringify(run), async () => {
      const wrapper = createWrapper(viewOf({}), HAND);
      // jsdom has no layout.
      row(wrapper, run.target).element.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);

      if (run.dragged !== undefined) {
        await row(wrapper, run.dragged).trigger('dragstart');
      }
      await row(wrapper, run.target).trigger('dragover', {clientY: run.clientY});

      expect(namesOf(wrapper)).deep.eq(run.expected);
    });
  }

  it('stops moving when the drag ends', async () => {
    const wrapper = createWrapper(viewOf({}), HAND);

    await row(wrapper, CardName.DONATION).trigger('dragstart');
    await row(wrapper, CardName.DONATION).trigger('dragend');
    await row(wrapper, CardName.ANTS).trigger('dragover');

    expect(namesOf(wrapper)).deep.eq(HAND.map((card) => card.name));
  });

  for (const run of [
    {
      filter: 'all',
      expected: [
        CardName.THARSIS_REPUBLIC,
        CardName.UNITED_NATIONS_MARS_INITIATIVE,
        CardName.HAL9000,
        CardName.EARTH_CATAPULT,
        CardName.ANTS,
        CardName.ALGAE,
        CardName.DONATION,
        CardName.COMET,
      ],
    },
    {filter: 'action', expected: [CardName.UNITED_NATIONS_MARS_INITIATIVE, CardName.HAL9000, CardName.ANTS]},
    {filter: 'permanent', expected: [CardName.THARSIS_REPUBLIC, CardName.EARTH_CATAPULT, CardName.ALGAE, CardName.DONATION]},
    {filter: 'event', expected: [CardName.COMET]},
  ]) {
    it('filters the played cards: ' + run.filter, async () => {
      const wrapper = await createPlayed({tableau: TABLEAU});

      await wrapper.find(`[data-test=filter-${run.filter}]`).trigger('click');

      expect(namesOf(wrapper)).deep.eq(run.expected);
      expect(wrapper.find(`[data-test=filter-${run.filter}]`).attributes('aria-pressed')).eq('true');
    });
  }

  it('says what matters about a played card', async () => {
    const wrapper = await createPlayed({tableau: TABLEAU, actionsThisGeneration: [CardName.ANTS]});

    expect(factsOf(wrapper, CardName.ANTS)).deep.eq(['Action: Remove 1 microbe from any card to add 1 to this card.', 'On this card: 3']);
    expect(factsOf(wrapper, CardName.DONATION)).deep.eq(['Prelude', 'Gain 21 M€.']);
    expect(row(wrapper, CardName.ANTS).find('[data-test=status]').text()).eq('Already used in this generation');
    expect(row(wrapper, CardName.DONATION).find('[data-test=status]').exists()).is.false;
    expect(wrapper.find('[data-test=deck]').text()).eq('Deck 182, discarded 24');
  });

  it('marks a corporation that is out of use', async () => {
    const wrapper = await createPlayed({tableau: [{name: CardName.PHARMACY_UNION, isDisabled: true}]});

    expect(row(wrapper, CardName.PHARMACY_UNION).find('[data-test=status]').text()).eq('Out of use');
  });

  it('shows one played card in full', async () => {
    const wrapper = await createPlayed({tableau: TABLEAU, actionsThisGeneration: [CardName.ANTS]});
    const full = () => wrapper.findAllComponents(Card).map((card) => card.props('card').name);
    expect(full()).is.empty;

    await button(wrapper, CardName.ALGAE).trigger('click');
    expect(full()).deep.eq([CardName.ALGAE]);

    await button(wrapper, CardName.ANTS).trigger('click');
    expect(full()).deep.eq([CardName.ANTS]);
    expect(wrapper.findComponent(Card).props('actionUsed')).is.true;
    expect(button(wrapper, CardName.ANTS).attributes('aria-expanded')).eq('true');

    await button(wrapper, CardName.ANTS).trigger('click');
    expect(full()).is.empty;
  });

  it('has the cards on Self-Replicating Robots and the underground tokens with all played cards', async () => {
    const wrapper = await createPlayed({
      tableau: [{name: CardName.SELF_REPLICATING_ROBOTS}],
      selfReplicatingRobotsCards: [{name: CardName.ALGAE, resources: 4, isSelfReplicatingRobotsCard: true}],
      underworldData: {corruption: 0, activeBonus: undefined, tokens: [{token: 'plant2', shelter: false, active: false}]},
    });
    expect(factsOf(wrapper, CardName.ALGAE)).contains('On this card: 4');
    expect(wrapper.text()).contains('Self-replicating Robots cards');
    expect(wrapper.findComponent(UndergroundTokens).exists()).is.true;

    await wrapper.find('[data-test=filter-permanent]').trigger('click');
    expect(namesOf(wrapper)).is.empty;
    expect(wrapper.findComponent(UndergroundTokens).exists()).is.false;
  });

  it('says when there are no cards', async () => {
    const wrapper = createWrapper(viewOf({tableau: [{name: CardName.ALGAE}]}));
    expect(wrapper.find('[data-test=empty]').text()).eq('You have no cards in your hand.');

    await wrapper.find('[data-test=section-played]').trigger('click');
    expect(wrapper.find('[data-test=empty]').exists()).is.false;

    await wrapper.find('[data-test=filter-event]').trigger('click');
    expect(wrapper.find('[data-test=empty]').text()).eq('There are no cards of this kind.');
  });

  it('is translated', async () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest(uiPl);
    const wrapper = await createPlayed({});

    expect(wrapper.findAll('.desktop-section').map((section) => section.text()))
      .deep.eq(['W ręce', 'Zagrane', 'Wszystkie', 'Z akcją', 'Stałe', 'Wydarzenia']);
    expect(wrapper.find('[data-test=deck]').text()).eq('Talia 182, odrzucone 24');
    expect(wrapper.find('[data-test=empty]').text()).eq('Nie ma kart tego rodzaju.');
  });
});
