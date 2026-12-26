import {flushPromises, mount, VueWrapper} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import Board from '@/client/components/Board.vue';
import PlayerInputFactory from '@/client/components/PlayerInputFactory.vue';
import SelectSpace from '@/client/components/SelectSpace.vue';
import WaitingFor from '@/client/components/WaitingFor.vue';
import Card from '@/client/components/card/Card.vue';
import BuyCardsDialog from '@/client/components/desktop/BuyCardsDialog.vue';
import CardDetailPanel from '@/client/components/desktop/CardDetailPanel.vue';
import CardsPanel from '@/client/components/desktop/CardsPanel.vue';
import ColoniesPanel from '@/client/components/desktop/ColoniesPanel.vue';
import CompactCard from '@/client/components/desktop/CompactCard.vue';
import DesktopHome from '@/client/components/desktop/DesktopHome.vue';
import DustBackground from '@/client/components/desktop/DustBackground.vue';
import GameInfoBox from '@/client/components/desktop/GameInfoBox.vue';
import GameMenu from '@/client/components/desktop/GameMenu.vue';
import GoalsPanel from '@/client/components/desktop/GoalsPanel.vue';
import HandBar from '@/client/components/desktop/HandBar.vue';
import MarsMap from '@/client/components/desktop/MarsMap.vue';
import NowPanel from '@/client/components/desktop/NowPanel.vue';
import ParameterBar from '@/client/components/desktop/ParameterBar.vue';
import PlayerChip from '@/client/components/desktop/PlayerChip.vue';
import PlayersPanel from '@/client/components/desktop/PlayersPanel.vue';
import PoliticsPanel from '@/client/components/desktop/PoliticsPanel.vue';
import ResourceColumn from '@/client/components/desktop/ResourceColumn.vue';
import ShortcutsDialog from '@/client/components/desktop/ShortcutsDialog.vue';
import TurnBox from '@/client/components/desktop/TurnBox.vue';
import MoonBoard from '@/client/components/moon/MoonBoard.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {SpaceType} from '@/common/boards/SpaceType';
import {CardName} from '@/common/cards/CardName';
import {Payment} from '@/common/inputs/Payment';
import {GameModel} from '@/common/models/GameModel';
import {MoonModel} from '@/common/models/MoonModel';
import {PlayerInputModel} from '@/common/models/PlayerInputModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {SpaceModel} from '@/common/models/SpaceModel';
import {SpaceId} from '@/common/Types';
import {range} from '@/common/utils/utils';
import {pressEscape, useFakeDialog} from '../FakeDialog';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import {fakeGameModel, fakeGameOptionsModel, fakePlayerViewModel, fakePublicPlayerModel} from '../testHelpers';
import buying from './fixtures/buying.json';
import ownTurn from './fixtures/own-turn.json';
import placement from './fixtures/placement.json';
import rivalsTurn from './fixtures/rivals-turn.json';

const PLACEMENT = placement.waitingFor as unknown as PlayerInputModel;
const BUYING = buying.waitingFor as unknown as PlayerInputModel;
const ACTION_MENU = ownTurn.waitingFor as unknown as PlayerInputModel;

describe('DesktopHome', () => {
  useFakeLocalStorage();

  let scrolledTo: Array<Element>;

  beforeEach(() => {
    PreferencesManager.resetForTest();
    // The server, for the log.
    vi.stubGlobal('fetch', async () => ({ok: true, json: async () => []}));
    // jsdom has no layout, so it has neither of these.
    vi.stubGlobal('ResizeObserver', class {
      public observe() {}
      public disconnect() {}
    });
    scrolledTo = [];
    Element.prototype.scrollIntoView = function() {
      scrolledTo.push(this);
    };
  });
  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
    global.localStorage.clear();
    PreferencesManager.resetForTest();
    vi.unstubAllGlobals();
  });

  // Stand in for the App members that the existing components reach through vueRoot.
  const ROOT = {
    componentsVisibility: {},
    getVisibilityState: () => true,
    setVisibilityState: () => {},
    isServerSideRequestInProgress: false,
    updatePlayer: async () => false,
  };

  function view(overrides?: Partial<PlayerViewModel>): PlayerViewModel {
    return {...fakePlayerViewModel({game: fakeGameModel({name: 'Rdza'})}), ...overrides};
  }

  function createWrapper(playerView = view()) {
    return mount(DesktopHome, {
      ...globalConfig,
      global: {...globalConfig.global, stubs: {WaitingFor: true}, mocks: ROOT},
      props: {playerView},
    });
  }

  /** Mounts a recorded game with nothing stubbed but the server, whose requests are returned. */
  function createGame(fixture: unknown) {
    const requests: Array<{url: string, body: unknown}> = [];
    vi.stubGlobal('fetch', async (url: string, options?: {method?: string, body?: unknown}) => {
      if (options?.method === 'POST') {
        requests.push({url, body: JSON.parse(String(options.body))});
        return {ok: false, status: 403};
      }
      return {ok: true, json: async () => []};
    });
    const wrapper = mount(DesktopHome, {
      ...globalConfig,
      global: {...globalConfig.global, components: {PlayerInputFactory}, mocks: ROOT},
      props: {playerView: structuredClone(fixture) as PlayerViewModel},
      // Some existing components find each other through the document.
      attachTo: document.body,
    });
    return {wrapper, requests};
  }

  type Wrapper = ReturnType<typeof createWrapper>;

  function selectedTab(wrapper: Wrapper): string | undefined {
    return wrapper.find('nav [aria-pressed=true]').attributes('data-test');
  }

  function isPanelVisible(wrapper: Wrapper): boolean {
    return wrapper.find<HTMLElement>('aside').element.style.display !== 'none';
  }

  /** Presses the focused button. In a browser, Enter and Space do that. */
  async function activateFocused() {
    const focused = document.activeElement;
    expect(focused).is.instanceOf(HTMLButtonElement);
    (focused as HTMLButtonElement).click();
    await flushPromises();
  }

  function moonModel(): MoonModel {
    const spaces = range(37).map((index): SpaceModel => ({
      id: `m${String(index + 1).padStart(2, '0')}` as SpaceId,
      spaceType: [0, 36].includes(index) ? SpaceType.COLONY : SpaceType.LAND,
      bonus: [],
    }));
    return {spaces, habitatRate: 0, miningRate: 0, logisticRate: 0};
  }

  it('shows the game name in the document title, as it is', () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest({'Red': 'Czerwony', 'Terraforming Mars': 'Terraformacja Marsa'});
    try {
      createWrapper(view({game: fakeGameModel({name: 'Red'})}));
    } finally {
      setTranslationsForTest(undefined);
    }

    expect(document.title).eq('Red | Terraformacja Marsa');
  });

  it('marks the page only while mounted', () => {
    const page = document.documentElement;
    page.classList.add('unrelated');

    const wrapper = createWrapper();
    expect([...page.classList]).to.have.members(['unrelated', 'desktop-ui']);

    wrapper.unmount();
    expect([...page.classList]).deep.eq(['unrelated']);

    page.classList.remove('unrelated');
  });

  it('honours the remove background preference', async () => {
    const wrapper = createWrapper();
    expect(wrapper.classes()).does.not.contain('desktop-home--plain');
    expect(wrapper.findComponent(DustBackground).exists()).to.be.true;

    PreferencesManager.INSTANCE.set('remove_background', true);
    await wrapper.vm.$nextTick();

    expect(wrapper.classes()).to.contain('desktop-home--plain');
    expect(wrapper.findComponent(DustBackground).exists()).to.be.false;
  });

  it('changes the background as Mars is terraformed', () => {
    const game = fakeGameModel({temperature: 8, oxygenLevel: 14, oceans: 9});

    expect(createWrapper(view({game})).findComponent(DustBackground).props('greening')).eq(1);
  });

  for (const component of [GameMenu, GameInfoBox, ParameterBar]) {
    it('has in the header: ' + component.__name, () => {
      expect(createWrapper().find('header').findComponent(component).exists()).to.be.true;
    });
  }

  it('has the players in turn order in the header', async () => {
    const players = [
      fakePublicPlayerModel({color: 'red'}),
      fakePublicPlayerModel({color: 'blue', isActive: true}),
      fakePublicPlayerModel({color: 'green'}),
    ];
    const game = fakeGameModel({passedPlayers: ['red'], gameOptions: fakeGameOptionsModel({showTimers: true})});
    const wrapper = createWrapper(view({game, players, thisPlayer: players[1]}));
    const chips = () => wrapper.find('header').findAllComponents(PlayerChip)
      .map((chip: VueWrapper<InstanceType<typeof PlayerChip>>) => chip.props());

    expect(chips()).deep.eq([
      {player: players[0], actionLabel: 'passed', isThisPlayer: false, isFirstPlayer: true, showTimer: true},
      {player: players[1], actionLabel: 'active', isThisPlayer: true, isFirstPlayer: false, showTimer: true},
      {player: players[2], actionLabel: 'next', isThisPlayer: false, isFirstPlayer: false, showTimer: true},
    ]);
  });

  it('opens the players from the header', async () => {
    const wrapper = createWrapper();
    await wrapper.find('[data-test=hide]').trigger('click');

    await wrapper.findComponent(PlayerChip).trigger('click');

    expect(isPanelVisible(wrapper)).to.be.true;
    expect(selectedTab(wrapper)).eq('players');
  });

  for (const run of [
    {colonies: false, turmoil: false, expected: ['now', 'cards', 'actions', 'goals', 'players']},
    {colonies: true, turmoil: true, expected: ['now', 'cards', 'actions', 'colonies', 'politics', 'goals', 'players']},
  ]) {
    it('has tabs only for the expansions in the game ' + JSON.stringify(run), () => {
      const gameOptions = fakeGameOptionsModel();
      gameOptions.expansions.colonies = run.colonies;
      const turmoil = run.turmoil ? ownTurn.game.turmoil as unknown as GameModel['turmoil'] : undefined;

      const wrapper = createWrapper(view({game: {...fakeGameModel(), gameOptions, turmoil}}));

      expect(wrapper.findAll('nav button').map((button) => button.attributes('data-test'))).deep.eq(run.expected);
    });
  }

  it('passes the prompt to one WaitingFor', () => {
    const waitingFor = createWrapper(view({waitingFor: PLACEMENT, requestId: 'r1'})).findAllComponents(WaitingFor);

    expect(waitingFor).to.have.length(1);
    expect(waitingFor[0].props('waitingfor')).deep.eq(PLACEMENT);
    expect(waitingFor[0].props('requestId')).eq('r1');
    expect(waitingFor[0].props('hideInput')).to.be.false;
  });

  it('keeps the same WaitingFor on every tab and with the panel hidden', async () => {
    const wrapper = createWrapper();
    const element = wrapper.findComponent(WaitingFor).element;
    const expectSame = () => {
      const all = wrapper.findAllComponents(WaitingFor);
      expect(all).to.have.length(1);
      expect(all[0].element === element).to.be.true;
    };

    for (const button of wrapper.findAll('nav button')) {
      await button.trigger('click');
      expectSame();
    }
    await wrapper.find('nav [data-test=now]').trigger('click');
    await wrapper.find('[data-test=hide]').trigger('click');
    expect(isPanelVisible(wrapper)).to.be.false;
    expectSame();
  });

  it('hides the panel until a tab is chosen', async () => {
    const wrapper = createWrapper();

    await wrapper.find('[data-test=hide]').trigger('click');
    expect(isPanelVisible(wrapper)).to.be.false;
    expect(wrapper.find('nav [aria-pressed=true]').exists()).to.be.false;

    await wrapper.find('nav [data-test=goals]').trigger('click');
    expect(isPanelVisible(wrapper)).to.be.true;
    expect(selectedTab(wrapper)).eq('goals');

    await wrapper.find('[data-test=close]').trigger('click');
    expect(selectedTab(wrapper)).eq('now');
  });

  it('gives the panel the place of the map on demand', async () => {
    const wrapper = createWrapper();
    const isExpanded = () => wrapper.find('#desktop-home').classes().includes('desktop-home--expanded');
    expect(isExpanded()).to.be.false;

    await wrapper.find('[data-test=expand]').trigger('click');
    await wrapper.find('nav [data-test=goals]').trigger('click');
    expect(isExpanded()).to.be.true;

    await wrapper.find('nav [data-test=now]').trigger('click');
    await wrapper.find('[data-test=hide]').trigger('click');
    expect(isExpanded()).to.be.false;
  });

  describe('search for life', () => {
    useFakeDialog();

    it('shows the result of a new search, but not of an old one', async () => {
      const color = view().thisPlayer.color;
      const search = [
        {message: '${0} used ${1} action', data: [{type: 2, value: color}, {type: 3, value: 'Search For Life'}]},
        {message: '${0} revealed and discarded ${1}', data: [{type: 2, value: color}, {type: 3, value: 'Ants'}]},
      ];
      let log = search;
      vi.stubGlobal('fetch', async () => ({ok: true, json: async () => log}));
      const wrapper = createWrapper();
      await flushPromises();
      expect(wrapper.find('[data-test=search-for-life]').exists()).to.be.false;

      log = [...search, ...search];
      await wrapper.setProps({playerView: view()});
      await flushPromises();

      expect(wrapper.find('[data-test=search-for-life]').exists()).to.be.true;
      await wrapper.find('[data-test=close-search]').trigger('click');
      expect(wrapper.find('[data-test=search-for-life]').exists()).to.be.false;
    });
  });

  for (const run of [
    {name: 'a rival moves', waitingFor: undefined},
    {name: 'the own turn starts', waitingFor: ACTION_MENU},
    {name: 'a drafted card can still be changed', waitingFor: {...BUYING, optional: true}},
  ]) {
    it('keeps the tab when ' + run.name, async () => {
      const wrapper = createWrapper();
      await wrapper.find('nav [data-test=players]').trigger('click');

      await wrapper.setProps({playerView: view({waitingFor: run.waitingFor, requestId: 'r1'})});

      expect(selectedTab(wrapper)).eq('players');
      expect(wrapper.find('[data-test=decision]').exists()).to.be.false;
    });
  }

  it('keeps the panel hidden when a rival moves', async () => {
    const wrapper = createWrapper();
    await wrapper.find('[data-test=hide]').trigger('click');

    await wrapper.setProps({playerView: view()});

    expect(isPanelVisible(wrapper)).to.be.false;
  });

  it('opens the panel once for every prompt', async () => {
    const wrapper = createWrapper();
    await wrapper.find('[data-test=hide]').trigger('click');

    await wrapper.setProps({playerView: view({waitingFor: PLACEMENT, requestId: 'r1'})});
    expect(isPanelVisible(wrapper)).to.be.true;
    expect(selectedTab(wrapper)).eq('now');

    await wrapper.find('nav [data-test=cards]').trigger('click');
    await wrapper.setProps({playerView: view({waitingFor: PLACEMENT, requestId: 'r1'})});
    expect(selectedTab(wrapper)).eq('cards');

    await wrapper.setProps({playerView: view({waitingFor: BUYING, requestId: 'r2'})});
    expect(selectedTab(wrapper)).eq('now');
  });

  it('shows a banner while the prompt is out of sight', async () => {
    const wrapper = createWrapper(view({waitingFor: PLACEMENT, requestId: 'r1'}));
    const banner = () => wrapper.find('[data-test=decision]');
    expect(banner().exists()).to.be.false;

    await wrapper.find('nav [data-test=cards]').trigger('click');
    expect(banner().text()).eq('Decision needed');

    await banner().trigger('click');
    expect(selectedTab(wrapper)).eq('now');
    expect(banner().exists()).to.be.false;

    await wrapper.find('[data-test=hide]').trigger('click');
    expect(banner().exists()).to.be.true;

    await wrapper.setProps({playerView: view()});
    expect(banner().exists()).to.be.false;
  });

  for (const run of [
    {name: 'own turn', fixture: ownTurn},
    {name: 'rival\'s turn', fixture: rivalsTurn},
    {name: 'placement', fixture: placement},
    {name: 'buying cards', fixture: buying},
  ]) {
    it('shows the existing components in a real game: ' + run.name, async () => {
      const {wrapper} = createGame(run.fixture);
      const {game, thisPlayer, cardsInHand} = run.fixture;

      expect(wrapper.find('.desktop-map').findComponent(MarsMap).props('game')).deep.eq(game);
      expect(wrapper.findComponent(Board).exists()).to.be.false;
      expect(wrapper.find('.desktop-resources').findComponent(ResourceColumn).props('player')).deep.eq(thisPlayer);
      expect(wrapper.find('.desktop-hand').findAllComponents(CompactCard)).to.have.length(cardsInHand.length);

      const content = () => wrapper.find('[data-test=content]');

      await wrapper.find('nav [data-test=cards]').trigger('click');
      const rows = () => content().findAll('.desktop-item').map((row) => row.attributes('data-test'));
      expect(rows()).to.have.members(cardsInHand.map((card) => card.name));
      await content().find('[data-test=section-played]').trigger('click');
      expect(rows()).to.have.members(thisPlayer.tableau.map((card) => card.name));

      await wrapper.find('nav [data-test=colonies]').trigger('click');
      expect(content().findComponent(ColoniesPanel).exists()).to.be.true;

      await wrapper.find('nav [data-test=politics]').trigger('click');
      expect(content().findComponent(PoliticsPanel).exists()).to.be.true;

      await wrapper.find('nav [data-test=goals]').trigger('click');
      expect(content().findComponent(GoalsPanel).exists()).to.be.true;

      await wrapper.find('nav [data-test=players]').trigger('click');
      expect(content().findComponent(PlayersPanel).exists()).to.be.true;
    });
  }

  describe('while the game waits', () => {
    /** Runs `action`, and lists the elements whose contents or looks it changes. */
    async function changedBy(wrapper: Wrapper, action: () => Promise<unknown>): Promise<Array<Element | null>> {
      const records: Array<MutationRecord> = [];
      const observer = new MutationObserver((newRecords) => {
        records.push(...newRecords);
      });
      observer.observe(wrapper.element, {
        subtree: true,
        childList: true,
        characterData: true,
        attributeFilter: ['class', 'style', 'src', 'href', 'disabled'],
      });
      await action();
      await flushPromises();
      records.push(...observer.takeRecords());
      observer.disconnect();
      return records.map(({target}) => target instanceof Element ? target : target.parentElement);
    }

    afterEach(() => {
      vi.useRealTimers();
    });

    for (const run of [
      {name: 'own turn', fixture: ownTurn},
      {name: 'rival\'s turn', fixture: rivalsTurn},
      {name: 'placement', fixture: placement},
      {name: 'buying cards', fixture: buying},
    ]) {
      it('changes only the clocks: ' + run.name, async () => {
        vi.useFakeTimers({toFake: ['setInterval', 'clearInterval', 'Date']});
        const fixture = structuredClone(run.fixture);
        fixture.game.gameOptions.showTimers = true;
        const {wrapper} = createGame(fixture);
        await flushPromises();

        const changed = await changedBy(wrapper, async () => vi.advanceTimersByTime(10_000));

        expect(changed).is.not.empty;
        expect(changed.filter((element) => !element?.closest('.player-timer'))).is.empty;
      });
    }

    it('changes nothing for an update without news', async () => {
      // Otherwise, the clock of the rival could reach the next second during the test.
      vi.useFakeTimers({toFake: ['setInterval', 'clearInterval', 'Date']});
      const {wrapper} = createGame(rivalsTurn);
      await flushPromises();

      const changed = await changedBy(wrapper, () => wrapper.setProps({playerView: structuredClone(rivalsTurn) as unknown as PlayerViewModel}));

      expect(changed).is.empty;
    });
  });

  for (const run of [
    {name: 'the prompt is on screen', hide: undefined},
    {name: 'another tab covers the prompt', hide: 'nav [data-test=cards]'},
    {name: 'the panel is hidden', hide: '[data-test=hide]'},
  ]) {
    it('places a tile when ' + run.name, async () => {
      const {wrapper, requests} = createGame(placement);
      await wrapper.vm.$nextTick();
      if (run.hide !== undefined) {
        await wrapper.find(run.hide).trigger('click');
      }

      // The confirmation dialog is inside the prompt, so it shows only if the prompt does.
      const isPromptVisible: Array<boolean> = [];
      const dialog = wrapper.findComponent(SelectSpace).find<HTMLDialogElement>('dialog');
      // jsdom does not implement this. Browsers focus the first control.
      dialog.element.showModal = () => {
        isPromptVisible.push(isPanelVisible(wrapper) && selectedTab(wrapper) === 'now');
        dialog.element.open = true;
        dialog.find('button').element.focus();
      };

      // The keyboard is enough: every control is a button that has the focus when it is needed.
      const target = wrapper.find<HTMLElement>('[aria-label="Select space C3"]');
      target.element.focus();
      await activateFocused();
      expect(isPromptVisible).deep.eq([true]);
      expect(target.attributes('aria-pressed')).eq('true');
      expect(requests).is.empty;

      expect(document.activeElement?.textContent).eq('Yes');
      await activateFocused();
      expect(requests).deep.eq([{
        url: 'player/input?id=' + placement.id,
        body: {requestId: placement.requestId, type: 'space', spaceId: '16'},
      }]);
    });
  }

  it('ends the turn through the prompt, whatever the panel shows', async () => {
    const {wrapper, requests} = createGame(ownTurn);
    await wrapper.find('nav [data-test=cards]').trigger('click');

    await wrapper.find('footer [data-test=end-turn]').trigger('click');
    await flushPromises();

    const index = ownTurn.waitingFor.options.findIndex((option) => option.title === 'End Turn');
    expect(requests).deep.eq([{
      url: 'player/input?id=' + ownTurn.id,
      body: {requestId: ownTurn.requestId, type: 'or', index, response: {type: 'option'}},
    }]);
    expect(selectedTab(wrapper)).eq('cards');
  });

  it('funds an award through the prompt', async () => {
    const {wrapper, requests} = createGame(ownTurn);
    await wrapper.find('nav [data-test=goals]').trigger('click');

    await wrapper.find('[data-test=Landlord] [data-test=button]').trigger('click');
    await flushPromises();

    const index = ownTurn.waitingFor.options.findIndex(({title}) => typeof title === 'object' && title.message === 'Fund an award (${0} M€)');
    expect(requests).deep.eq([{
      url: 'player/input?id=' + ownTurn.id,
      body: {requestId: ownTurn.requestId, type: 'or', index, response: {type: 'or', index: 0, response: {type: 'option'}}},
    }]);
    expect(selectedTab(wrapper)).eq('goals');
  });

  it('trades with a colony through the prompt', async () => {
    const {wrapper, requests} = createGame(ownTurn);
    await wrapper.find('nav [data-test=colonies]').trigger('click');

    await wrapper.find('[data-test=Pluto] [data-test=button]').trigger('click');
    await flushPromises();

    const index = ownTurn.waitingFor.options.findIndex(({title}) => title === 'Trade with a colony tile');
    expect(requests).deep.eq([{
      url: 'player/input?id=' + ownTurn.id,
      body: {
        requestId: ownTurn.requestId,
        type: 'or',
        index,
        response: {
          type: 'and',
          responses: [
            {type: 'or', index: 0, response: {type: 'option'}},
            {type: 'colony', colonyName: 'Pluto'},
          ],
        },
      },
    }]);
    expect(selectedTab(wrapper)).eq('colonies');
  });

  it('sends a delegate through the prompt', async () => {
    const {wrapper, requests} = createGame(ownTurn);
    await wrapper.find('nav [data-test=politics]').trigger('click');

    await wrapper.find('[data-test=Unity] [data-test=send]').trigger('click');
    await flushPromises();

    const index = ownTurn.waitingFor.options.findIndex(({title}) => title === 'Send a delegate in an area (5 M€)');
    expect(requests).deep.eq([{
      url: 'player/input?id=' + ownTurn.id,
      body: {requestId: ownTurn.requestId, type: 'or', index, response: {type: 'party', partyName: 'Unity'}},
    }]);
    expect(selectedTab(wrapper)).eq('politics');
  });

  it('replaces the original action menu, and only that', async () => {
    const {wrapper} = createGame(ownTurn);
    const hideInput = () => wrapper.findComponent(WaitingFor).props('hideInput');
    expect(hideInput()).to.be.true;
    expect(wrapper.find('[data-test=prompt]').findComponent(NowPanel).exists()).to.be.true;

    await wrapper.setProps({playerView: structuredClone(placement) as unknown as PlayerViewModel});
    expect(hideInput()).to.be.false;
    expect(selectedTab(wrapper)).eq('now');
    expect(wrapper.findComponent(NowPanel).exists()).to.be.false;

    await wrapper.setProps({playerView: structuredClone(rivalsTurn) as unknown as PlayerViewModel});
    expect(wrapper.findComponent(NowPanel).exists()).to.be.true;
  });

  describe('buying cards', () => {
    useFakeDialog();

    it('replaces the prompt with a window that can be reopened', async () => {
      const {wrapper, requests} = createGame(buying);
      const dialog = wrapper.findComponent(BuyCardsDialog).element as HTMLDialogElement;
      expect(dialog.open).to.be.true;
      expect(wrapper.findComponent(WaitingFor).props('hideInput')).to.be.true;

      pressEscape(dialog);
      await flushPromises();
      expect(dialog.open).to.be.false;
      expect(requests).is.empty;

      await wrapper.find('[data-test=reopen-buy] [data-test=button]').trigger('click');
      expect(dialog.open).to.be.true;

      pressEscape(dialog);
      await wrapper.find('[data-test=hide]').trigger('click');
      await wrapper.find('[data-test=decision]').trigger('click');
      expect(dialog.open).to.be.true;
      expect(selectedTab(wrapper)).eq('now');
    });

    it('sends the choice through the prompt, and keeps it until the next prompt', async () => {
      const {wrapper, requests} = createGame(buying);
      await wrapper.find('[data-test="Land Claim"] [data-test=select]').trigger('click');
      const label = () => wrapper.find('[data-test=buy]').text();

      await wrapper.setProps({playerView: structuredClone(buying) as unknown as PlayerViewModel});
      expect(label()).eq('Buy 1 for 3 M€');

      await wrapper.find('[data-test=buy]').trigger('click');
      await flushPromises();
      expect(requests).deep.eq([{
        url: 'player/input?id=' + buying.id,
        body: {requestId: buying.requestId, type: 'card', cards: [CardName.LAND_CLAIM]},
      }]);
      // The server refused, so the player can try again.
      expect(label()).eq('Buy 1 for 3 M€');

      await wrapper.setProps({playerView: {...structuredClone(buying), requestId: 'new'} as unknown as PlayerViewModel});
      expect(label()).eq('Buy none');

      await wrapper.setProps({playerView: structuredClone(rivalsTurn) as unknown as PlayerViewModel});
      expect(wrapper.findComponent(BuyCardsDialog).exists()).to.be.false;
      expect(wrapper.find('[data-test=reopen-buy]').exists()).to.be.false;
    });

    it('keeps the original prompt when buying is one of the options', () => {
      const waitingFor = {type: 'or', title: 'Select one option', buttonLabel: 'Save', options: [buying.waitingFor]};
      const {wrapper} = createGame({...buying, waitingFor});

      expect(wrapper.findComponent(BuyCardsDialog).exists()).to.be.false;
      expect(wrapper.findComponent(WaitingFor).props('hideInput')).to.be.false;
    });
  });

  it('answers from the first tab, through the prompt', async () => {
    const convertHeat = {type: 'option', title: 'Convert 8 heat into temperature', buttonLabel: 'Convert heat'};
    const waitingFor = {...ownTurn.waitingFor, options: [convertHeat, ...ownTurn.waitingFor.options]};
    const {wrapper, requests} = createGame({...ownTurn, waitingFor});

    await wrapper.find('[data-test=heat] [data-test=button]').trigger('click');
    await flushPromises();

    expect(requests.map(({body}) => body)).deep.eq([
      {requestId: ownTurn.requestId, type: 'or', index: 0, response: {type: 'option'}},
    ]);
    expect(selectedTab(wrapper)).eq('now');
  });

  for (const run of [
    {open: ['actions', 'greenery'], expected: {tab: 'actions', section: 'projects', targets: 2}},
    {open: ['actions', 'cardActions'], expected: {tab: 'actions', section: 'cards', targets: 0}},
    {open: ['players', 'log'], expected: {tab: 'players', section: 'log', targets: 0}},
  ] as const) {
    it('follows a shortcut from the first tab, once: ' + run.open.join(' '), async () => {
      const convertPlants = {type: 'space', title: 'Convert ${0} plants into greenery', buttonLabel: 'Save', spaces: ['16', '17']};
      const waitingFor = {...ownTurn.waitingFor, options: [convertPlants, ...ownTurn.waitingFor.options]};
      const {wrapper} = createGame({...ownTurn, waitingFor});
      const section = () => wrapper.find('[data-test=content] [data-test^=section-][aria-pressed=true]').attributes('data-test');
      const targets = () => wrapper.find('.desktop-map').findAll('[data-test=target]').length;

      wrapper.findComponent(NowPanel).vm.$emit('open', ...run.open);
      await flushPromises();
      expect(selectedTab(wrapper)).eq(run.expected.tab);
      expect(section()).eq('section-' + run.expected.section);
      expect(targets()).eq(run.expected.targets);

      await wrapper.find('[data-test=close]').trigger('click');
      expect(targets()).eq(0);
      await wrapper.find(`nav [data-test=${run.expected.tab}]`).trigger('click');
      expect(section()).eq(run.expected.tab === 'actions' ? 'section-projects' : 'section-results');
      expect(targets()).eq(0);
    });
  }

  it('answers an unknown action', async () => {
    const unknown = {type: 'option', title: 'An action from the future', buttonLabel: 'Do it'};
    const options = [...ownTurn.waitingFor.options, unknown];
    const index = ownTurn.waitingFor.options.length;
    const {wrapper, requests} = createGame({...ownTurn, waitingFor: {...ownTurn.waitingFor, options}});
    await wrapper.find('nav [data-test=actions]').trigger('click');
    await wrapper.find('[data-test=section-other]').trigger('click');

    await wrapper.find(`[data-test=other-${index}] [data-test=button]`).trigger('click');
    await flushPromises();

    expect(requests.map(({body}) => body)).deep.eq([
      {requestId: ownTurn.requestId, type: 'or', index, response: {type: 'option'}},
    ]);
  });

  it('places a greenery from the actions, or cancels it', async () => {
    const convertPlants = {type: 'space', title: 'Convert ${0} plants into greenery', buttonLabel: 'Save', spaces: ['16', '17']};
    const waitingFor = {...ownTurn.waitingFor, options: [convertPlants, ...ownTurn.waitingFor.options]};
    const {wrapper, requests} = createGame({...ownTurn, waitingFor});
    const targets = () => wrapper.find('.desktop-map').findAll('[data-test=target]');
    await wrapper.find('nav [data-test=actions]').trigger('click');
    const toggle = wrapper.find('[data-test=plants] [data-test=button]');
    expect(targets()).is.empty;

    await toggle.trigger('click');
    expect(targets()).has.length(2);
    await toggle.trigger('click');
    expect(targets()).is.empty;
    expect(requests).is.empty;

    await toggle.trigger('click');
    await wrapper.find('[data-test=hide]').exists();
    const dialog = wrapper.findComponent(SelectSpace).find<HTMLDialogElement>('dialog');
    dialog.element.showModal = () => {
      dialog.element.open = true;
    };
    await targets()[0].trigger('click');
    await flushPromises();
    expect(selectedTab(wrapper)).eq('actions');
    await dialog.find('.btn-primary').trigger('click');
    await flushPromises();

    expect(requests.map(({body}) => body)).deep.eq([
      {requestId: ownTurn.requestId, type: 'or', index: 0, response: {type: 'space', spaceId: '16'}},
    ]);
  });

  it('offers only the legal spaces, and only during the choice', async () => {
    const {wrapper} = createGame(placement);
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.desktop-map').findAll('[data-test=target]')).has.length(placement.waitingFor.spaces.length);

    await wrapper.setProps({playerView: structuredClone(rivalsTurn) as unknown as PlayerViewModel});

    expect(wrapper.find('.desktop-map').find('[data-test=target]').exists()).to.be.false;
  });

  it('says on the map what the space is for, until the choice is over', async () => {
    const {wrapper} = createGame(placement);
    await wrapper.vm.$nextTick();
    const message = () => wrapper.find('.desktop-map').find('[data-test=message]');
    expect(message().text()).eq('Select space for city tile');

    await wrapper.find('nav [data-test=cards]').trigger('click');
    expect(message().text()).eq('Select space for city tile');

    const {waitingFor: _, ...answered} = structuredClone(placement);
    await wrapper.setProps({playerView: answered as unknown as PlayerViewModel});
    expect(message().exists()).to.be.false;
  });

  it('hides the tiles on every board', async () => {
    const {wrapper} = createGame({...ownTurn, game: {...ownTurn.game, moon: moonModel()}});
    expect(wrapper.findComponent(MoonBoard).props('tileView')).eq('show');

    await wrapper.find('[data-test=toggle-tiles]').trigger('click');

    expect(wrapper.findComponent(MoonBoard).props('tileView')).eq('hide');
    expect(wrapper.findComponent(MarsMap).props('tilesHidden')).to.be.true;
  });

  it('shows the prompt when a space of the Moon is chosen', async () => {
    const {wrapper, requests} = createGame({
      ...placement,
      game: {...placement.game, moon: moonModel()},
      waitingFor: {...placement.waitingFor, spaces: ['m05']},
    });
    await wrapper.find('nav [data-test=cards]').trigger('click');

    await wrapper.find('#moon_board [data_space_id="m06"]').trigger('click');
    expect(selectedTab(wrapper)).eq('cards');

    await wrapper.find('#moon_board [data_space_id="m05"]').trigger('click');
    expect(selectedTab(wrapper)).eq('now');

    await wrapper.findComponent(SelectSpace).find('dialog .btn-primary').trigger('click');
    await flushPromises();
    expect(requests.map(({body}) => body)).deep.eq([{requestId: placement.requestId, type: 'space', spaceId: 'm05'}]);
  });

  it('highlights a space from the log on the map', async () => {
    const {wrapper} = createGame(ownTurn);
    await wrapper.find('nav [data-test=players]').trigger('click');

    wrapper.findComponent(PlayersPanel).vm.$emit('spaceClicked', '16');
    await wrapper.vm.$nextTick();

    expect(wrapper.find('.desktop-map').findAll('[data-test=highlight]')).has.length(1);
  });

  it('requests the log once for every change in the game', async () => {
    const urls: Array<string> = [];
    vi.stubGlobal('fetch', async (url: string) => {
      urls.push(url);
      return {ok: true, json: async () => []};
    });
    const playerView = view();
    const wrapper = createWrapper(playerView);
    await flushPromises();
    await wrapper.find('nav [data-test=players]').trigger('click');
    await wrapper.find('[data-test=section-log]').trigger('click');
    await flushPromises();
    expect(urls).has.length(1);

    await wrapper.setProps({playerView: {...playerView}});
    await flushPromises();
    expect(urls).has.length(2);
  });

  it('shows drafted cards with the prompt', async () => {
    const wrapper = createWrapper();
    expect(wrapper.find('[data-test=drafted]').exists()).to.be.false;

    await wrapper.setProps({playerView: view({draftedCards: [{name: CardName.ANTS}]})});

    expect(wrapper.find('[data-test=prompt] [data-test=drafted]').findComponent(Card).props('card').name).eq(CardName.ANTS);
  });

  it('keeps the same order in the hand and in the panel', async () => {
    const wrapper = createWrapper(view({cardsInHand: [{name: CardName.ANTS}, {name: CardName.ALGAE}]}));
    const orders = () => ({
      hand: wrapper.findAllComponents(CompactCard).map((card: VueWrapper<InstanceType<typeof CompactCard>>) => card.props('card').name),
      panel: wrapper.findAll('[data-test=content] .desktop-item').map((row) => row.attributes('data-test')),
    });
    await wrapper.find('nav [data-test=cards]').trigger('click');

    await wrapper.find('[data-test=content] [data-test=Algae] [data-test=move-up]').trigger('click');
    expect(orders()).deep.eq({hand: [CardName.ALGAE, CardName.ANTS], panel: [CardName.ALGAE, CardName.ANTS]});

    await wrapper.find('[data-test=sort]').setValue('cost');
    expect(orders()).deep.eq({hand: [CardName.ANTS, CardName.ALGAE], panel: [CardName.ANTS, CardName.ALGAE]});
  });

  it('replaces the list with the card that is chosen there', async () => {
    const wrapper = createWrapper(view({cardsInHand: [{name: CardName.ANTS}]}));
    vi.stubGlobal('matchMedia', () => ({matches: false}));
    await wrapper.find('nav [data-test=cards]').trigger('click');

    await wrapper.find('[data-test=content] [data-test=Ants] [data-test=button]').trigger('click');
    expect(wrapper.findComponent(CardDetailPanel).props('card').name).eq(CardName.ANTS);
    expect(wrapper.findComponent(CardsPanel).exists()).to.be.false;
    expect(wrapper.find('aside h2').text()).eq('Ants');
    expect(scrolledTo).contains(wrapper.find('.desktop-hand-card').element);

    await wrapper.find('nav [data-test=cards]').trigger('click');
    expect(wrapper.findComponent(CardDetailPanel).exists()).to.be.false;
    expect(wrapper.findComponent(CardsPanel).exists()).to.be.true;
    expect(wrapper.find('aside h2').text()).eq('Cards');
  });

  it('plays a card from the hand', async () => {
    vi.stubGlobal('matchMedia', () => ({matches: false}));
    const {wrapper, requests} = createGame(ownTurn);
    const card = wrapper.findAllComponents(CompactCard)
      .find((card: VueWrapper<InstanceType<typeof CompactCard>>) => card.props('card').name === CardName.COMMUNITY_SERVICES);

    await card?.trigger('click');
    await wrapper.find('[data-test=payment] [data-test=save]').trigger('click');
    await flushPromises();

    const index = ownTurn.waitingFor.options.findIndex((option) => option.title === 'Play project card');
    expect(requests.map(({body}) => body)).deep.eq([{
      requestId: ownTurn.requestId,
      type: 'or',
      index,
      response: {type: 'projectCard', card: CardName.COMMUNITY_SERVICES, payment: Payment.of({megacredits: 13})},
    }]);
    // The server refused, so the player can try again.
    expect(wrapper.findComponent(CardDetailPanel).exists()).to.be.true;
  });

  it('has preludes and CEOs in the hand', () => {
    const wrapper = createWrapper(view({
      preludeCardsInHand: [{name: CardName.DONATION}],
      ceoCardsInHand: [{name: CardName.HAL9000}],
      cardsInHand: [{name: CardName.ANTS}],
    }));

    expect(wrapper.findComponent(HandBar).props('cards').map((card) => card.name))
      .deep.eq([CardName.DONATION, CardName.HAL9000, CardName.ANTS]);
  });

  it('shows the details of a card until it is clicked again or leaves the hand', async () => {
    const cardsInHand = [{name: CardName.ANTS}, {name: CardName.ALGAE}];
    const wrapper = createWrapper(view({cardsInHand}));
    const cards = () => wrapper.findAll('.desktop-hand-card');
    const pressed = () => cards().map((card) => card.attributes('aria-pressed'));
    const shown = () => wrapper.findComponent(CardDetailPanel);
    // jsdom does not implement this.
    vi.stubGlobal('matchMedia', () => ({matches: false}));
    await wrapper.find('[data-test=hide]').trigger('click');

    await cards()[1].trigger('click');
    expect(isPanelVisible(wrapper)).to.be.true;
    expect(selectedTab(wrapper)).eq('cards');
    expect(shown().props('card').name).eq(CardName.ALGAE);
    expect(pressed()).deep.eq(['false', 'true']);

    await cards()[1].trigger('click');
    expect(shown().exists()).to.be.false;
    expect(pressed()).deep.eq(['false', 'false']);

    // While another tab covers the card, a click brings it back.
    await cards()[0].trigger('click');
    await wrapper.find('nav [data-test=goals]').trigger('click');
    expect(pressed()).deep.eq(['false', 'false']);
    await cards()[0].trigger('click');
    expect(shown().props('card').name).eq(CardName.ANTS);

    await wrapper.setProps({playerView: view({cardsInHand})});
    expect(shown().exists()).to.be.true;

    await wrapper.setProps({playerView: view({cardsInHand: [{name: CardName.ALGAE}]})});
    expect(shown().exists()).to.be.false;
    expect(selectedTab(wrapper)).eq('cards');
  });

  describe('hotkeys', () => {
    useFakeDialog();

    type Key = {code: string} & Partial<Pick<KeyboardEvent, 'key' | 'shiftKey' | 'ctrlKey' | 'altKey' | 'metaKey'>>;

    /** Presses a key, by default on whatever has the focus. Returns true if the screen used it. */
    async function press(init: Key, target: Element | null = document.activeElement): Promise<boolean> {
      const event = new KeyboardEvent('keydown', {bubbles: true, cancelable: true, ...init});
      target?.dispatchEvent(event);
      await flushPromises();
      return event.defaultPrevented;
    }

    for (const run of [
      {code: 'KeyS', expected: 'players'},
      {code: 'KeyF', expected: 'colonies'},
      {code: 'Digit1', expected: 'now'},
      {code: 'Digit2', expected: 'cards'},
      {code: 'Digit3', expected: 'actions'},
      {code: 'Digit4', expected: 'colonies'},
      {code: 'Digit5', expected: 'politics'},
      {code: 'Digit6', expected: 'goals'},
      {code: 'Digit7', expected: 'players'},
    ]) {
      it('opens a tab ' + JSON.stringify(run), async () => {
        const {wrapper} = createGame(ownTurn);
        await wrapper.find('[data-test=hide]').trigger('click');

        expect(await press({code: run.code})).to.be.true;

        expect(isPanelVisible(wrapper)).to.be.true;
        expect(selectedTab(wrapper)).eq(run.expected);
      });
    }

    for (const run of [
      {code: 'Digit4', expected: 'goals'},
      {code: 'Digit5', expected: 'players'},
      {code: 'Digit6', expected: undefined},
      {code: 'Digit0', expected: undefined},
      {code: 'KeyF', expected: undefined},
      {code: 'KeyG', expected: undefined},
    ]) {
      it('knows only the tabs of the game ' + JSON.stringify(run), async () => {
        const gameOptions = fakeGameOptionsModel();
        gameOptions.expansions.colonies = false;
        const wrapper = createWrapper(view({game: fakeGameModel({gameOptions, turmoil: undefined})}));

        expect(await press({code: run.code})).eq(run.expected !== undefined);

        expect(selectedTab(wrapper)).eq(run.expected ?? 'now');
      });
    }

    it('moves the focus to the map, one Tab before the legal spaces', async () => {
      const {wrapper} = createGame(placement);

      expect(await press({code: 'KeyA'})).to.be.true;

      const map = wrapper.findComponent(MarsMap).element;
      expect(document.activeElement === map).to.be.true;
      expect(map.querySelector('button, a, input, select')?.getAttribute('data-test')).eq('target');
    });

    it('moves the focus to the hand', async () => {
      const {wrapper} = createGame(ownTurn);

      expect(await press({code: 'KeyD'})).to.be.true;

      expect(document.activeElement === wrapper.find('.desktop-hand-card').element).to.be.true;
      expect(selectedTab(wrapper)).eq('now');
    });

    for (const run of [
      {name: 'Shift', init: {code: 'Digit7', shiftKey: true}},
      {name: 'Control', init: {code: 'KeyS', ctrlKey: true}},
      {name: 'Alt', init: {code: 'KeyS', altKey: true}},
      {name: 'Meta', init: {code: 'KeyS', metaKey: true}},
      {name: 'Control and ?', init: {code: 'Slash', key: '?', shiftKey: true, ctrlKey: true}},
    ]) {
      it('leaves combinations to the browser: ' + run.name, async () => {
        const {wrapper} = createGame(ownTurn);

        expect(await press(run.init)).to.be.false;

        expect(selectedTab(wrapper)).eq('now');
        expect(wrapper.find<HTMLDialogElement>('[data-test=shortcuts]').element.open).to.be.false;
      });
    }

    for (const name of ['input', 'select', 'textarea']) {
      it('leaves the keys to a field: ' + name, async () => {
        const {wrapper} = createGame(ownTurn);
        const field = document.createElement(name);
        wrapper.element.append(field);

        expect(await press({code: 'KeyS'}, field)).to.be.false;
        expect(await press({code: 'Slash', key: '?', shiftKey: true}, field)).to.be.false;

        expect(selectedTab(wrapper)).eq('now');
      });
    }

    it('does nothing behind a window', async () => {
      const {wrapper} = createGame(buying);
      const dialog = wrapper.find<HTMLDialogElement>('[data-test=buy-cards]').element;
      expect(dialog.open).to.be.true;
      expect(await press({code: 'KeyS'})).to.be.false;
      expect(selectedTab(wrapper)).eq('now');

      pressEscape(dialog);
      expect(await press({code: 'KeyS'})).to.be.true;
      expect(selectedTab(wrapper)).eq('players');
    });

    it('does nothing behind a popup of an existing component', async () => {
      const {wrapper} = createGame(ownTurn);
      const popup = document.createElement('div');
      popup.className = 'popup-outer';
      wrapper.element.append(popup);

      expect(await press({code: 'KeyS'})).to.be.false;
    });

    for (const run of [
      {code: 'Slash', key: '?', shiftKey: true},
      // The Canadian French keyboard.
      {code: 'Digit6', key: '?', shiftKey: true},
    ]) {
      it('shows the help ' + JSON.stringify(run), async () => {
        const {wrapper} = createGame(ownTurn);

        expect(await press(run)).to.be.true;

        const help = wrapper.findComponent(ShortcutsDialog);
        expect(help.find('dialog').element.open).to.be.true;
        expect(help.props('tabs')).has.length(7);
        expect(selectedTab(wrapper)).eq('now');
      });
    }

    it('stops with the screen', async () => {
      const {wrapper} = createGame(ownTurn);
      wrapper.unmount();

      expect(await press({code: 'KeyS'})).to.be.false;
    });
  });

  describe('focus', () => {
    useFakeDialog();

    const panel = (wrapper: Wrapper) => wrapper.find('aside').element;

    /** Presses Tab until `selector` has the focus. Fails if it is not reachable from here. */
    function tabTo(wrapper: Wrapper, selector: string) {
      const screen: Element = wrapper.element;
      const region = screen.querySelector('dialog[open]') ?? screen;
      const reachable = Array.from(region.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, [tabindex="0"]'))
        .filter((element) => !element.matches(':disabled, dialog:not([open]) *, [style*="display: none"] *'));
      const start = document.activeElement;
      const next = reachable.find((element) => element.matches(selector) &&
        (start === null || (start.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0));
      expect(next, selector).is.not.undefined;
      next?.focus();
    }

    function update(wrapper: Wrapper, fixture: unknown) {
      return wrapper.setProps({playerView: structuredClone(fixture) as PlayerViewModel});
    }

    it('lasts for a whole turn without a mouse', async () => {
      // The recorded player can't afford the city.
      const game = structuredClone(ownTurn) as unknown as PlayerViewModel;
      if (game.waitingFor?.type === 'or') {
        for (const option of game.waitingFor.options) {
          if (option.type === 'projectCard') {
            option.cards.forEach((card) => card.isDisabled = false);
          }
        }
      }
      const {wrapper, requests} = createGame(game);
      document.body.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, code: 'Digit3'}));
      await flushPromises();
      expect(document.activeElement === panel(wrapper)).to.be.true;

      tabTo(wrapper, `[data-test="${CardName.CITY_STANDARD_PROJECT}"] [data-test=button]`);
      await activateFocused();
      expect(requests).has.length(1);

      await update(wrapper, placement);
      await flushPromises();
      expect(document.activeElement === wrapper.findComponent(MarsMap).element).to.be.true;

      tabTo(wrapper, '[data-test=target]');
      await activateFocused();
      // Browsers do this when the window opens.
      tabTo(wrapper, '.btn-primary');
      await activateFocused();
      expect(requests).has.length(2);

      await update(wrapper, ownTurn);
      await flushPromises();
      expect(document.activeElement === panel(wrapper)).to.be.true;

      tabTo(wrapper, '[data-test=end-turn]');
      await activateFocused();
      expect(requests).has.length(3);

      await update(wrapper, rivalsTurn);
      await flushPromises();
      expect(document.activeElement === panel(wrapper)).to.be.true;
    });

    it('goes to the first button when the panel closes under it', async () => {
      const {wrapper} = createGame(ownTurn);
      const hide = wrapper.find<HTMLElement>('[data-test=hide]');
      hide.element.focus();

      await activateFocused();

      expect(document.activeElement === wrapper.find('nav button').element).to.be.true;
    });

    it('goes to the panel when its button is gone', async () => {
      const {wrapper} = createGame(rivalsTurn);
      await wrapper.find('nav [data-test=cards]').trigger('click');
      wrapper.find<HTMLElement>('[data-test=close]').element.focus();

      await activateFocused();

      expect(document.activeElement === panel(wrapper)).to.be.true;
    });

    it('goes to the panel when the window for buying cards closes', async () => {
      const {wrapper} = createGame(buying);

      pressEscape(wrapper.findComponent(BuyCardsDialog).element as HTMLDialogElement);

      expect(document.activeElement === panel(wrapper)).to.be.true;
      tabTo(wrapper, '[data-test=reopen-buy] [data-test=button]');
    });

    for (const run of [
      {name: 'nothing had it', selector: undefined},
      {name: 'its button is still there', selector: 'nav [data-test=goals]'},
    ]) {
      it('stays where it is when ' + run.name, async () => {
        const {wrapper} = createGame(ownTurn);
        const focused = run.selector === undefined ? document.body : wrapper.find<HTMLElement>(run.selector).element;
        focused.focus();

        await update(wrapper, placement);
        await flushPromises();

        expect(document.activeElement === focused).to.be.true;
      });
    }
  });

  it('lays the turn box flat next to a folded hand', async () => {
    const wrapper = createWrapper();
    expect(wrapper.findComponent(TurnBox).props('compact')).to.be.false;

    await wrapper.find('[data-test=toggle-hand]').trigger('click');

    expect(wrapper.findComponent(TurnBox).props('compact')).to.be.true;
  });
});
