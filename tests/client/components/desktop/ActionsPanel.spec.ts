import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import {getCards} from '@/client/cards/ClientCardManifest';
import PlayerInputFactory from '@/client/components/PlayerInputFactory.vue';
import SelectCard from '@/client/components/SelectCard.vue';
import Card from '@/client/components/card/Card.vue';
import AppButton from '@/client/components/common/AppButton.vue';
import SelectProjectCardToPlay from '@/client/components/SelectProjectCardToPlay.vue';
import ActionsPanel from '@/client/components/desktop/ActionsPanel.vue';
import {MapSelection} from '@/client/components/desktop/MapSelection';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {CardOrderStorage} from '@/client/utils/CardOrderStorage';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {CardName} from '@/common/cards/CardName';
import {CardType} from '@/common/cards/CardType';
import {InputResponse} from '@/common/inputs/InputResponse';
import {Payment} from '@/common/inputs/Payment';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {CardModel} from '@/common/models/CardModel';
import {PlayerInputModel, SelectCardModel, SelectProjectCardToPlayModel} from '@/common/models/PlayerInputModel';
import {PlayerViewModel, PublicPlayerModel} from '@/common/models/PlayerModel';
import {PartyName} from '@/common/turmoil/PartyName';
import {Units} from '@/common/Units';
import baseCards from '@/locales/pl/base_cards.json';
import standardProjects from '@/locales/pl/standard_projects.json';
import ui from '@/locales/pl/ui.json';
import uiCards from '@/locales/pl/UI_cards.json';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import ownTurn from './fixtures/own-turn.json';
import placement from './fixtures/placement.json';
import rivalsTurn from './fixtures/rivals-turn.json';

const CONVERT_PLANTS = {
  type: 'space',
  title: {message: 'Convert ${0} plants into greenery', data: [{type: LogMessageDataType.RAW_STRING, value: '7'}]},
  buttonLabel: 'Save',
  spaces: ['16', '17'],
} as PlayerInputModel;
const CONVERT_HEAT: PlayerInputModel = {
  type: 'option',
  title: 'Convert 8 heat into temperature',
  buttonLabel: 'Convert heat',
  warnings: ['maxtemp'],
};
const KELVINISTS_HEAT: PlayerInputModel = {
  type: 'option',
  title: {
    message: '${0} (Turmoil ${1})',
    data: [
      {type: LogMessageDataType.STRING, value: 'Convert 6 heat into temperature'},
      {type: LogMessageDataType.PARTY, value: PartyName.KELVINISTS},
    ],
  },
  buttonLabel: 'Convert heat',
};
const PASS: PlayerInputModel = {type: 'option', title: 'Pass for this generation', buttonLabel: 'Pass', warnings: ['pass']};

describe('ActionsPanel', () => {
  useFakeLocalStorage();

  beforeEach(() => {
    PreferencesManager.resetForTest();
    PreferencesManager.INSTANCE.set('hide_tile_confirmation', true);
  });
  afterEach(() => {
    setTranslationsForTest(undefined);
    global.localStorage.clear();
    PreferencesManager.resetForTest();
    vi.restoreAllMocks();
  });

  type Overrides = {
    options?: ReadonlyArray<PlayerInputModel>,
    player?: Partial<PublicPlayerModel>,
    requestId?: string,
  };

  /** The recorded own turn, with only `options` in the menu if they are given. */
  function view({options, player, requestId}: Overrides = {}): PlayerViewModel {
    const playerView = structuredClone(ownTurn) as unknown as PlayerViewModel;
    Object.assign(playerView.thisPlayer, player);
    if (options !== undefined && playerView.waitingFor?.type === 'or') {
      playerView.waitingFor.options = [...options];
    }
    playerView.requestId = requestId ?? playerView.requestId;
    return playerView;
  }

  /** The standard projects of the recorded turn, with these changes. */
  function projects(input: Partial<SelectProjectCardToPlayModel>): SelectProjectCardToPlayModel {
    const recorded = structuredClone(ownTurn.waitingFor.options.find((option) => option.title === 'Standard projects'));
    return {...recorded as unknown as SelectProjectCardToPlayModel, ...input};
  }

  function project(name: CardName, overrides?: Partial<CardModel>): CardModel {
    return {name, calculatedCost: 10, standardProjectCanPayWith: {}, reserveUnits: Units.EMPTY, ...overrides};
  }

  const SELECT_CARDS = {type: 'card', min: 1, showOnlyInLearnerMode: false, showOwner: false, showSelectAll: false} as const;

  function cardAction(cards: ReadonlyArray<CardModel>): SelectCardModel {
    return {
      ...SELECT_CARDS,
      title: 'Perform an action from a played card',
      buttonLabel: 'Take action',
      cards,
      max: 1,
      selectBlueCardAction: true,
    };
  }

  function sellPatents(cards: ReadonlyArray<CardModel>): SelectCardModel {
    return {...SELECT_CARDS, title: 'Sell patents', buttonLabel: 'Sell', cards, max: cards.length, selectBlueCardAction: false};
  }

  function createWrapper(playerView: PlayerViewModel) {
    const mapSelection = new MapSelection();
    const wrapper = mount(ActionsPanel, {
      ...globalConfig,
      global: {...globalConfig.global, components: {PlayerInputFactory}, provide: {[MapSelection.KEY as symbol]: mapSelection}},
      props: {playerView},
    });
    return {wrapper, mapSelection};
  }

  type Wrapper = ReturnType<typeof createWrapper>['wrapper'];

  const row = (wrapper: Wrapper, key: string) => wrapper.find(`[data-test="${key}"]`);
  const button = (wrapper: Wrapper, key: string) => row(wrapper, key).find('[data-test=button]');

  /** The tooltip of a disabled button. `undefined` when the button is enabled. */
  function blocked(wrapper: Wrapper, key: string): string | undefined {
    const {disabled, title} = button(wrapper, key).attributes();
    return disabled === undefined ? undefined : title;
  }

  function responses(wrapper: Wrapper): Array<InputResponse> {
    return (wrapper.emitted<[InputResponse]>('respond') ?? []).map(([response]) => response);
  }

  it('lists the actions of a real game', () => {
    const {wrapper} = createWrapper(view());

    expect(wrapper.findAll('[data-test=button]').map((button) => button.attributes('aria-label'))).deep.eq([
      'Heat the planet: 8 heat',
      'Plant a greenery: 8 plants',
      'Power Plant: 11 M€',
      'Asteroid: 14 M€',
      'Air Scrapping: 15 M€',
      'Build Colony: 17 M€',
      'Aquifer: 18 M€',
      'Greenery: 23 M€',
      'City: 25 M€',
      'Pass for this generation: Pass',
    ]);
    expect(blocked(wrapper, CardName.GREENERY_STANDARD_PROJECT)).to.be.undefined;
    expect(blocked(wrapper, CardName.CITY_STANDARD_PROJECT)).eq('Not available now');
    expect(wrapper.find('[data-test=note]').exists()).to.be.false;
  });

  it('starts a standard project with the same answer as the original form', async () => {
    const {wrapper} = createWrapper(view());
    const index = ownTurn.waitingFor.options.findIndex((option) => option.title === 'Standard projects');
    const answers: Array<unknown> = [];
    const form = mount(SelectProjectCardToPlay, {
      ...globalConfig,
      props: {
        playerView: view(),
        playerinput: projects({cards: [project(CardName.AQUIFER_STANDARD_PROJECT, {calculatedCost: 18})]}),
        onsave: (response) => answers.push(response),
        showsave: true,
        showtitle: false,
      },
    });
    await form.find('[data-test=save]').trigger('click');

    await button(wrapper, CardName.AQUIFER_STANDARD_PROJECT).trigger('click');

    expect(responses(wrapper)).deep.eq([{
      type: 'or',
      index,
      response: {type: 'projectCard', card: CardName.AQUIFER_STANDARD_PROJECT, payment: Payment.of({megacredits: 18})},
    }]);
    expect(responses(wrapper).map((response) => response.type === 'or' && response.response)).deep.eq(answers);
  });

  const STEEL: Partial<CardModel> = {standardProjectCanPayWith: {steel: true}};
  const TITANIUM: Partial<CardModel> = {standardProjectCanPayWith: {titanium: true}, reserveUnits: Units.of({titanium: 1})};
  const paymentRuns: ReadonlyArray<{
    name: string,
    card?: Partial<CardModel>,
    input?: Partial<SelectProjectCardToPlayModel>,
    player?: Partial<PublicPlayerModel>,
    expected: boolean,
  }> = [
    {name: 'only M€', player: {steel: 5, titanium: 5, heat: 5}, expected: false},
    {name: 'steel', card: STEEL, player: {steel: 1}, expected: true},
    {name: 'no steel left', card: STEEL, player: {steel: 0}, expected: false},
    {name: 'titanium', card: TITANIUM, player: {titanium: 2}, expected: true},
    {name: 'only reserved titanium', card: TITANIUM, player: {titanium: 1}, expected: false},
    {name: 'titanium as M€', input: {paymentOptions: {lunaTradeFederationTitanium: true}}, player: {titanium: 1}, expected: true},
    {name: 'heat as M€', input: {paymentOptions: {heat: true}}, expected: true},
    {name: 'seeds', card: {standardProjectCanPayWith: {seeds: true}}, input: {seeds: 1}, expected: true},
    {name: 'seeds for another project', input: {seeds: 1}, expected: false},
    {name: 'asteroids', card: {standardProjectCanPayWith: {kuiperAsteroids: true}}, input: {kuiperAsteroids: 1}, expected: true},
    {name: 'data', input: {auroraiData: 1}, expected: true},
    {name: 'science', input: {spireScience: 1}, expected: true},
    {name: 'an extra cost', card: {additionalProjectCosts: {redsCost: 3}}, expected: true},
  ];
  for (const run of paymentRuns) {
    it('asks for the payment only when there is something to choose: ' + run.name, async () => {
      const name = CardName.ASTEROID_STANDARD_PROJECT;
      const {wrapper} = createWrapper(view({
        options: [projects({cards: [project(name, run.card)], ...run.input})],
        player: {megacredits: 20, steel: 0, titanium: 0, heat: 0, ...run.player},
      }));

      await button(wrapper, name).trigger('click');

      expect(wrapper.find('[data-test=form]').exists()).eq(run.expected);
      expect(responses(wrapper)).has.length(run.expected ? 0 : 1);
    });
  }

  it('sends the chosen payment', async () => {
    const name = CardName.EXCAVATE_STANDARD_PROJECT;
    const {wrapper} = createWrapper(view({
      options: [PASS, projects({cards: [project(CardName.ASTEROID_STANDARD_PROJECT), project(name, {...STEEL, calculatedCost: 7})]})],
      player: {megacredits: 20, steel: 3, steelValue: 2},
    }));
    expect(button(wrapper, name).attributes('aria-expanded')).eq('false');
    expect(button(wrapper, CardName.ASTEROID_STANDARD_PROJECT).attributes('aria-expanded')).to.be.undefined;

    await button(wrapper, name).trigger('click');
    expect(button(wrapper, name).attributes('aria-expanded')).eq('true');
    await wrapper.find('[data-test=form] [data-test=save]').trigger('click');

    expect(responses(wrapper)).deep.eq([
      {type: 'or', index: 1, response: {type: 'projectCard', card: name, payment: Payment.of({steel: 3, megacredits: 1})}},
    ]);
  });

  it('closes the payment again', async () => {
    const name = CardName.EXCAVATE_STANDARD_PROJECT;
    const {wrapper} = createWrapper(view({options: [projects({cards: [project(name, STEEL)]})], player: {steel: 3}}));

    await button(wrapper, name).trigger('click');
    await button(wrapper, name).trigger('click');

    expect(wrapper.find('[data-test=form]').exists()).to.be.false;
    expect(responses(wrapper)).is.empty;
  });

  it('shows resources that a project needs besides M€', () => {
    const name = CardName.MOON_MINE_STANDARD_PROJECT;
    const card = project(name, {calculatedCost: 20, reserveUnits: Units.of({titanium: 1})});
    const {wrapper} = createWrapper(view({options: [projects({cards: [card]})]}));

    expect(button(wrapper, name).text()).eq('20 M€ + 1 Titanium');
  });

  for (const run of [
    {name: 'eight heat', option: CONVERT_HEAT, expected: {label: '8 heat', warning: 'Note: the temperature is already at its goal.'}},
    {name: 'the policy of the Kelvinists', option: KELVINISTS_HEAT, expected: {label: '6 heat', warning: ''}},
  ]) {
    it('converts heat: ' + run.name, async () => {
      const {wrapper} = createWrapper(view({options: [PASS, run.option]}));
      const warnings = row(wrapper, 'heat').find('[data-test=warnings]');
      expect(button(wrapper, 'heat').text()).eq(run.expected.label);
      expect(warnings.exists() ? warnings.text() : '').eq(run.expected.warning);

      await button(wrapper, 'heat').trigger('click');

      expect(responses(wrapper)).deep.eq([{type: 'or', index: 1, response: {type: 'option'}}]);
    });
  }

  it('places a greenery on the map', async () => {
    const {wrapper, mapSelection} = createWrapper(view({options: [PASS, CONVERT_PLANTS]}));
    expect(button(wrapper, 'plants').text()).eq('7 plants');
    expect(mapSelection.spaces).to.be.undefined;

    await button(wrapper, 'plants').trigger('click');
    expect([...mapSelection.spaces ?? []]).deep.eq(['16', '17']);
    expect(row(wrapper, 'plants').find('[data-test=effect]').text()).eq('Choose a space on the map');
    expect(responses(wrapper)).is.empty;

    mapSelection.select('17');
    expect(responses(wrapper)).deep.eq([{type: 'or', index: 1, response: {type: 'space', spaceId: '17'}}]);
  });

  it('cancels a greenery without telling the server', async () => {
    const {wrapper, mapSelection} = createWrapper(view({options: [CONVERT_PLANTS, CONVERT_HEAT, projects({}), PASS]}));
    const others = ['heat', CardName.AQUIFER_STANDARD_PROJECT, 'pass'];

    await button(wrapper, 'plants').trigger('click');
    expect(button(wrapper, 'plants').text()).eq('Cancel');
    expect(others.map((key) => blocked(wrapper, key))).deep.eq(others.map(() => 'Choose a space on the map first'));

    await button(wrapper, 'plants').trigger('click');
    expect(button(wrapper, 'plants').text()).eq('7 plants');
    expect(others.map((key) => blocked(wrapper, key))).deep.eq(others.map(() => undefined));
    expect(mapSelection.spaces).to.be.undefined;
    expect(responses(wrapper)).is.empty;
  });

  it('passes only after a second click', async () => {
    const {wrapper} = createWrapper(view({options: [CONVERT_HEAT, PASS]}));
    expect(row(wrapper, 'pass').text()).to.contain('You will not take any more actions this generation.');

    await button(wrapper, 'pass').trigger('click');
    expect(button(wrapper, 'pass').text()).eq('Are you sure?');
    expect(responses(wrapper)).is.empty;

    await button(wrapper, 'pass').trigger('click');
    expect(responses(wrapper)).deep.eq([{type: 'or', index: 1, response: {type: 'option'}}]);
    expect(button(wrapper, 'pass').text()).eq('Pass');
  });

  it('forgets the first click on pass when the menu changes', async () => {
    const {wrapper} = createWrapper(view({requestId: 'r1'}));
    await button(wrapper, 'pass').trigger('click');

    await wrapper.setProps({playerView: view({requestId: 'r1'})});
    expect(button(wrapper, 'pass').text()).eq('Are you sure?');

    await wrapper.setProps({playerView: view({requestId: 'r2'})});
    expect(button(wrapper, 'pass').text()).eq('Pass');
  });

  for (const run of [
    {name: 'too little', player: {heat: 3, plants: 6}, expected: {heat: 'You have 3 of 8 heat', plants: 'You have 6 of 8 plants'}},
    {name: 'Ecoline', player: {heat: 3, plants: 6, tableau: [{name: CardName.ECOLINE}]}, expected: {heat: 'You have 3 of 8 heat', plants: 'You have 6 of 7 plants'}},
    {name: 'enough', player: {heat: 9, plants: 9}, expected: {heat: 'Not available now', plants: 'Not available now'}},
  ]) {
    it('says why heat and plants can\'t be converted: ' + run.name, () => {
      const {wrapper} = createWrapper(view({options: [PASS], player: run.player}));

      expect({heat: blocked(wrapper, 'heat'), plants: blocked(wrapper, 'plants')}).deep.eq(run.expected);
    });
  }

  it('needs less heat under the Kelvinists', () => {
    const playerView = view({options: [PASS], player: {heat: 5}});
    const {turmoil} = playerView.game;
    if (turmoil?.politicalAgendas === undefined) {
      throw new Error('Expected Turmoil');
    }
    turmoil.ruling = PartyName.KELVINISTS;
    turmoil.politicalAgendas.kelvinists.policyId = 'kp03';

    expect(blocked(createWrapper(playerView).wrapper, 'heat')).eq('You have 5 of 6 heat');
  });

  it('can\'t pass during Head Start', () => {
    const {wrapper} = createWrapper(view({options: [CONVERT_HEAT]}));

    expect(blocked(wrapper, 'pass')).eq('Not available during Head Start');
    expect(blocked(wrapper, 'heat')).to.be.undefined;
  });

  for (const run of [
    {name: 'rival\'s turn', fixture: rivalsTurn, expected: 'Not your turn'},
    {name: 'placing a tile', fixture: placement, expected: 'Choose a space on the map first'},
  ]) {
    it('offers nothing without the menu: ' + run.name, () => {
      const {wrapper} = createWrapper(structuredClone(run.fixture) as unknown as PlayerViewModel);

      expect(['heat', 'plants', 'pass'].map((key) => blocked(wrapper, key))).deep.eq([run.expected, run.expected, run.expected]);
      expect(wrapper.findAll('[data-test=button]')).has.length(3);
      expect(wrapper.find('[data-test=note]').exists()).to.be.true;
    });
  }

  async function openSection(playerView: PlayerViewModel, section: 'cards' | 'sell' | 'other') {
    const {wrapper} = createWrapper(playerView);
    await wrapper.find(`[data-test=section-${section}]`).trigger('click');
    return wrapper;
  }

  /** What the original form answers after clicking its inputs for `names`, in that order. */
  async function originalAnswers(playerView: PlayerViewModel, playerinput: SelectCardModel, names: ReadonlyArray<CardName>) {
    const answers: Array<InputResponse> = [];
    const form = mount(SelectCard, {
      ...globalConfig,
      props: {playerView, playerinput, onsave: (response: InputResponse) => answers.push(response), showsave: true, showtitle: false},
    });
    for (const name of names) {
      const box = form.findAll('label').find((label) => label.findComponent(Card).props('card').name === name);
      await box?.find('input').setValue(true);
    }
    await form.findAllComponents(AppButton)[0].trigger('click');
    return answers;
  }

  const titles = (wrapper: Wrapper) => wrapper.findAll('h3').map((title) => title.text());
  const effects = (wrapper: Wrapper, key: string) => row(wrapper, key).findAll('[data-test=effect]').map((effect) => effect.text());

  it('uses a card with the same answer as the original form', async () => {
    const input = cardAction([{name: CardName.SEARCH_FOR_LIFE, resources: 2, warnings: ['noEffect']}, {name: CardName.ELECTRO_CATAPULT}]);
    const playerView = view({options: [PASS, input]});
    const wrapper = await openSection(playerView, 'cards');
    expect(titles(wrapper)).deep.eq(['Electro Catapult', 'Search For Life']);
    expect(effects(wrapper, CardName.SEARCH_FOR_LIFE)).deep.eq([
      'Action: Spend 1 M€ to reveal the top card of the draw deck. If that card has a microbe tag, add a science resource here.',
      'On this card: 2',
    ]);
    expect(row(wrapper, CardName.SEARCH_FOR_LIFE).find('[data-test=warnings]').text()).eq('This action will have no effect.');

    await button(wrapper, CardName.SEARCH_FOR_LIFE).trigger('click');

    const [response] = await originalAnswers(playerView, input, [CardName.SEARCH_FOR_LIFE]);
    expect(response).deep.eq({type: 'card', cards: [CardName.SEARCH_FOR_LIFE]});
    expect(responses(wrapper)).deep.eq([{type: 'or', index: 1, response}]);
  });

  it('lists the played cards whose action can\'t be used, after those that can', async () => {
    const wrapper = await openSection(view({
      options: [cardAction([{name: CardName.SEARCH_FOR_LIFE}])],
      player: {
        tableau: [
          {name: CardName.ELECTRO_CATAPULT},
          {name: CardName.SEARCH_FOR_LIFE},
          {name: CardName.SPACE_ELEVATOR},
          {name: CardName.ECOLINE},
          {name: CardName.FLOYD},
        ],
        actionsThisGeneration: [CardName.SPACE_ELEVATOR],
      },
    }), 'cards');

    expect(titles(wrapper)).deep.eq(['Search For Life', 'Electro Catapult', 'Space Elevator']);
    expect(blocked(wrapper, CardName.SEARCH_FOR_LIFE)).to.be.undefined;
    expect(blocked(wrapper, CardName.ELECTRO_CATAPULT)).eq('Not available now');
    expect(blocked(wrapper, CardName.SPACE_ELEVATOR)).eq('Already used in this generation');
    expect(button(wrapper, CardName.SPACE_ELEVATOR).text()).eq('Used');
  });

  it('describes the action of every card', async () => {
    const notPlayed = [CardType.CEO, CardType.STANDARD_ACTION, CardType.STANDARD_PROJECT];
    const cards = getCards((card) => card.hasAction && !notPlayed.includes(card.type));
    const wrapper = await openSection(view({options: [cardAction(cards.map(({name}) => ({name})))]}), 'cards');

    // This card spreads the text over several symbols, so its row has only the name and the resources.
    expect(cards.map(({name}) => name).filter((name) => !/action: /i.test(effects(wrapper, name)[0]))).deep.eq([CardName.BOARD_OF_DIRECTORS]);
  });

  it('sells cards with the same answer as the original form', async () => {
    const playerView = view();
    const index = ownTurn.waitingFor.options.findIndex((option) => option.title === 'Sell patents');
    const input = ownTurn.waitingFor.options[index] as unknown as SelectCardModel;
    // Neither the order in the hand nor the order in the prompt.
    const names = [CardName.MICRO_MILLS, CardName.LOCAL_HEAT_TRAPPING, CardName.VENUS_GOVERNOR];
    const wrapper = await openSection(playerView, 'sell');
    const sell = wrapper.find('[data-test=sell]');
    expect(titles(wrapper)).deep.eq(input.cards.map((card) => card.name));
    expect(effects(wrapper, CardName.MICRO_MILLS)).deep.eq(['Cost 3 M€']);
    expect(sell.text()).eq('Choose cards');
    expect(sell.attributes('disabled')).is.not.undefined;

    for (const name of [CardName.CARETAKER_CONTRACT, ...names, CardName.CARETAKER_CONTRACT]) {
      await button(wrapper, name).trigger('click');
    }
    expect(button(wrapper, CardName.MICRO_MILLS).attributes('aria-pressed')).eq('true');
    expect(button(wrapper, CardName.CARETAKER_CONTRACT).attributes('aria-pressed')).eq('false');
    expect(sell.text()).eq('Sell 3 for 3 M€');
    expect(responses(wrapper)).is.empty;
    await sell.trigger('click');

    const [response] = await originalAnswers(playerView, input, names);
    expect(response).deep.eq({type: 'card', cards: names});
    expect(responses(wrapper)).deep.eq([{type: 'or', index, response}]);
  });

  it('shows the hand in the player\'s own order', async () => {
    const playerView = view();
    CardOrderStorage.updateCardOrder(playerView.id, {[CardName.MICRO_MILLS]: 1, [CardName.VENUS_GOVERNOR]: 2});

    const wrapper = await openSection(playerView, 'sell');

    expect(titles(wrapper).slice(0, 3)).deep.eq(['Micro-Mills', 'Venus Governor', 'Local Heat Trapping']);
  });

  it('forgets the cards to sell when the menu changes', async () => {
    const wrapper = await openSection(view({requestId: 'r1'}), 'sell');
    await button(wrapper, CardName.MICRO_MILLS).trigger('click');

    await wrapper.setProps({playerView: view({requestId: 'r1'})});
    expect(wrapper.find('[data-test=sell]').text()).eq('Sell 1 for 1 M€');

    await wrapper.setProps({playerView: view({requestId: 'r2'})});
    expect(wrapper.find('[data-test=sell]').text()).eq('Choose cards');
  });

  it('only shows cards during a rival\'s turn', async () => {
    const playerView = structuredClone(rivalsTurn) as unknown as PlayerViewModel;
    playerView.thisPlayer.tableau = [{name: CardName.ELECTRO_CATAPULT}];
    playerView.cardsInHand = [{name: CardName.MICRO_MILLS, calculatedCost: 3}];

    expect(blocked(await openSection(playerView, 'cards'), CardName.ELECTRO_CATAPULT)).eq('Not your turn');
    const wrapper = await openSection(playerView, 'sell');
    expect(blocked(wrapper, CardName.MICRO_MILLS)).eq('Not your turn');
    expect(wrapper.find('[data-test=sell]').attributes()).to.include({disabled: '', title: 'Not your turn'});
    expect(wrapper.find('[data-test=note]').exists()).to.be.false;
  });

  for (const run of [
    {section: 'cards', expected: 'You have no cards with actions.'},
    {section: 'sell', expected: 'You have no cards to sell.'},
  ] as const) {
    it('says when there is nothing to show: ' + run.section, async () => {
      const playerView = view({options: [PASS], player: {tableau: []}});
      playerView.cardsInHand = [];

      const wrapper = await openSection(playerView, run.section);

      expect(wrapper.find('[data-test=empty]').text()).eq(run.expected);
      expect(wrapper.find('[data-test=sell]').exists()).to.be.false;
    });
  }

  const UNKNOWN_CHOICE: PlayerInputModel = {
    type: 'or',
    title: 'An action from the future',
    buttonLabel: 'Confirm',
    options: [
      {type: 'option', title: 'First', buttonLabel: 'First'},
      {type: 'option', title: 'Second', buttonLabel: 'Second'},
    ],
  };

  it('lists the actions of a real game that have no control elsewhere', async () => {
    const wrapper = await openSection(view(), 'other');

    expect(titles(wrapper)).deep.eq([
      'Trade with a colony tile',
      'Send a delegate in an area (5 M€)',
      'Fund an award (8 M€)',
      'All actions (list)',
    ]);
  });

  for (const run of [
    {name: 'playable', isDisabled: undefined, expected: ['Play project card', 'All actions (list)']},
    {name: 'not playable', isDisabled: true, expected: ['All actions (list)']},
  ]) {
    it('offers to play a card on Self-Replicating Robots: ' + run.name, async () => {
      const inHand = {name: CardName.MICRO_MILLS};
      const onRobots = {name: CardName.SPACE_ELEVATOR, isDisabled: run.isDisabled};
      const playerView = view({options: [projects({title: 'Play project card', cards: [inHand, onRobots]})]});
      playerView.cardsInHand = [inHand];

      expect(titles(await openSection(playerView, 'other'))).deep.eq(run.expected);
    });
  }

  it('takes an unknown action that needs no choice', async () => {
    const unknown: PlayerInputModel = {type: 'option', title: 'An action from the future', buttonLabel: 'Do it', warnings: ['noEffect']};
    const wrapper = await openSection(view({options: [PASS, unknown]}), 'other');
    expect(row(wrapper, 'other-1').find('h3').text()).eq('An action from the future');
    expect(row(wrapper, 'other-1').find('[data-test=warnings]').text()).eq('This action will have no effect.');
    expect(button(wrapper, 'other-1').text()).eq('Do it');

    await button(wrapper, 'other-1').trigger('click');

    expect(responses(wrapper)).deep.eq([{type: 'or', index: 1, response: {type: 'option'}}]);
  });

  it('answers an unknown action with its original form', async () => {
    const wrapper = await openSection(view({options: [PASS, UNKNOWN_CHOICE]}), 'other');
    expect(wrapper.find('[data-test=form]').exists()).to.be.false;

    await button(wrapper, 'other-1').trigger('click');
    expect(button(wrapper, 'other-1').text()).eq('Close');
    await row(wrapper, 'other-1').findAll('input[type=radio]')[1].setValue(true);
    expect(responses(wrapper)).is.empty;
    await row(wrapper, 'other-1').findComponent(AppButton).trigger('click');

    expect(responses(wrapper)).deep.eq([
      {type: 'or', index: 1, response: {type: 'or', index: 1, response: {type: 'option'}}},
    ]);
  });

  it('offers the spaces of an unknown action only while it is open', async () => {
    const unknown = {type: 'space', title: 'A space from the future', buttonLabel: 'Save', spaces: ['16']} as PlayerInputModel;
    const {wrapper, mapSelection} = createWrapper(view({options: [PASS, unknown]}));
    await wrapper.find('[data-test=section-other]').trigger('click');
    expect(mapSelection.spaces).to.be.undefined;

    await button(wrapper, 'other-1').trigger('click');
    mapSelection.select('16');
    expect(responses(wrapper)).deep.eq([{type: 'or', index: 1, response: {type: 'space', spaceId: '16'}}]);

    await button(wrapper, 'other-1').trigger('click');
    expect(mapSelection.spaces).to.be.undefined;
  });

  it('answers any action from the full list', async () => {
    const wrapper = await openSection(view({options: [UNKNOWN_CHOICE, CONVERT_HEAT, PASS]}), 'other');

    await button(wrapper, 'other-0').trigger('click');
    await button(wrapper, 'list').trigger('click');
    expect(wrapper.findAll('[data-test=form]')).has.length(1);
    const list = row(wrapper, 'list').find('[data-test=form]');
    const option = list.findAll('label').find((label) => label.text() === 'Pass for this generation');
    await option?.find('input').setValue(true);
    await row(wrapper, 'list').findComponent(AppButton).trigger('click');

    expect(responses(wrapper)).deep.eq([{type: 'or', index: 2, response: {type: 'option'}}]);
  });

  it('has a full list even when every action has a control elsewhere', async () => {
    const wrapper = await openSection(view({options: [CONVERT_HEAT, PASS]}), 'other');

    expect(titles(wrapper)).deep.eq(['All actions (list)']);
  });

  it('has no other actions during a rival\'s turn', async () => {
    const wrapper = await openSection(structuredClone(rivalsTurn) as unknown as PlayerViewModel, 'other');

    expect(titles(wrapper)).is.empty;
    expect(wrapper.find('[data-test=empty]').text()).eq('Other actions appear here on your turn.');
  });

  it('cancels a greenery when another section opens', async () => {
    const {wrapper, mapSelection} = createWrapper(view({options: [CONVERT_PLANTS]}));
    await button(wrapper, 'plants').trigger('click');

    await wrapper.find('[data-test=section-sell]').trigger('click');
    expect(mapSelection.spaces).to.be.undefined;

    await wrapper.find('[data-test=section-projects]').trigger('click');
    expect(button(wrapper, 'plants').text()).eq('7 plants');
  });

  it('is translated to Polish', async () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest({...baseCards, ...standardProjects, ...ui, ...uiCards});
    const log = vi.spyOn(console, 'log');

    const {wrapper} = createWrapper(view({
      options: [
        CONVERT_HEAT,
        projects({}),
        PASS,
        cardAction([{name: CardName.SEARCH_FOR_LIFE}]),
        sellPatents([{name: CardName.ALGAE, calculatedCost: 10}]),
        {type: 'party', title: 'Send a delegate in an area (3 M€)', buttonLabel: 'Send delegate', parties: [PartyName.REDS]},
      ],
      player: {tableau: [{name: CardName.ELECTRO_CATAPULT}], actionsThisGeneration: [CardName.ELECTRO_CATAPULT]},
    }));

    expect(button(wrapper, 'heat').text()).eq('8 ciepła');
    expect(row(wrapper, CardName.AQUIFER_STANDARD_PROJECT).find('[data-test=effect]').text()).eq('Połóż ocean, WT +1');
    await wrapper.find('[data-test=section-cards]').trigger('click');
    expect(button(wrapper, CardName.SEARCH_FOR_LIFE).text()).eq('Użyj');
    expect(button(wrapper, CardName.ELECTRO_CATAPULT).text()).eq('Użyta');
    await wrapper.find('[data-test=section-sell]').trigger('click');
    await button(wrapper, CardName.ALGAE).trigger('click');
    expect(wrapper.find('[data-test=sell]').text()).eq('Sprzedaj 1 za 1 M€');
    await wrapper.find('[data-test=section-other]').trigger('click');
    expect(titles(wrapper)).deep.eq(['Wyślij delegata z rezerwy (za 3 M€)', 'Wszystkie akcje (lista)']);
    expect(log.mock.calls.filter(([message]) => String(message).includes('please translate'))).is.empty;
  });
});
