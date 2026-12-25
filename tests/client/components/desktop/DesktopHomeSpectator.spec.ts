import {flushPromises, mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import WaitingFor from '@/client/components/WaitingFor.vue';
import ActionsPanel from '@/client/components/desktop/ActionsPanel.vue';
import BuyCardsDialog from '@/client/components/desktop/BuyCardsDialog.vue';
import DesktopHome from '@/client/components/desktop/DesktopHome.vue';
import GameInfoBox from '@/client/components/desktop/GameInfoBox.vue';
import HandBar from '@/client/components/desktop/HandBar.vue';
import MarsMap from '@/client/components/desktop/MarsMap.vue';
import ParameterBar from '@/client/components/desktop/ParameterBar.vue';
import PlayerChip from '@/client/components/desktop/PlayerChip.vue';
import PlayersPanel from '@/client/components/desktop/PlayersPanel.vue';
import ResourceColumn from '@/client/components/desktop/ResourceColumn.vue';
import TurnBox from '@/client/components/desktop/TurnBox.vue';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {LogMessage} from '@/common/logs/LogMessage';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {LogMessageType} from '@/common/logs/LogMessageType';
import {SpectatorModel} from '@/common/models/SpectatorModel';
import {useFakeDialog} from '../FakeDialog';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import ownTurn from './fixtures/own-turn.json';
import {toSpectator} from './toSpectator';

/** Words on the buttons that only a player has. */
const ACTIONS = /^(Trade|Send|Use|Claim|Fund|End Turn|Undo|Pass)$/;

describe('DesktopHome for a spectator', () => {
  useFakeLocalStorage();
  useFakeDialog();

  let log: Array<LogMessage>;
  let requests: Array<string>;

  beforeEach(() => {
    PreferencesManager.resetForTest();
    log = [];
    requests = [];
    vi.stubGlobal('fetch', async (url: string) => {
      requests.push(url);
      return {ok: true, json: async () => log};
    });
    // jsdom has none of these.
    vi.stubGlobal('matchMedia', () => ({matches: false}));
    vi.stubGlobal('ResizeObserver', class {
      public observe() {}
      public disconnect() {}
    });
    Element.prototype.scrollIntoView = () => {};
  });
  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
    vi.unstubAllGlobals();
    global.localStorage.clear();
    PreferencesManager.resetForTest();
  });

  function createWrapper(playerView: SpectatorModel = toSpectator(ownTurn)) {
    return mount(DesktopHome, {
      ...globalConfig,
      global: {...globalConfig.global, stubs: {WaitingFor: true}},
      props: {playerView},
      attachTo: document.body,
    });
  }

  type Wrapper = ReturnType<typeof createWrapper>;

  function tabsOf(wrapper: Wrapper): ReadonlyArray<string | undefined> {
    return wrapper.findAll('nav button').map((button) => button.attributes('data-test'));
  }

  async function open(wrapper: Wrapper, tab: string) {
    await wrapper.find(`nav [data-test=${tab}]`).trigger('click');
    await flushPromises();
  }

  it('has the layout of the game screen, with everyone\'s results open', () => {
    const wrapper = createWrapper();

    for (const component of [GameInfoBox, ParameterBar, MarsMap, PlayersPanel]) {
      expect(wrapper.findComponent(component).exists(), component.__name).is.true;
    }
    expect(wrapper.findAllComponents(PlayerChip)).has.length(ownTurn.players.length);
    expect(wrapper.find('[data-test=spectator-badge]').text()).eq('Spectator');
  });

  it('has nothing that belongs to one player', () => {
    const wrapper = createWrapper();

    for (const component of [HandBar, TurnBox, ResourceColumn, ActionsPanel, BuyCardsDialog]) {
      expect(wrapper.findComponent(component).exists(), component.__name).is.false;
    }
    expect(tabsOf(wrapper)).deep.eq(['now', 'colonies', 'politics', 'goals', 'players']);
  });

  it('has no button for an action on any tab', async () => {
    const wrapper = createWrapper();

    for (const tab of tabsOf(wrapper)) {
      await open(wrapper, String(tab));
      expect(wrapper.findAll('button').map((button) => button.text()).filter((text) => ACTIONS.test(text)), tab).is.empty;
    }
  });

  it('calls nobody "You"', async () => {
    const wrapper = createWrapper();

    expect(wrapper.findAll('[data-test=name]').map((name) => name.text())).does.not.include('You');
    expect(wrapper.findAll('thead [data-test=player]').map((name) => name.text())).deep.eq(ownTurn.players.map(({name}) => name));
  });

  it('polls the server on every tab, without showing a prompt', async () => {
    const wrapper = createWrapper();
    const waitingFor = wrapper.findComponent(WaitingFor);

    await open(wrapper, 'now');

    expect(wrapper.findAllComponents(WaitingFor)).has.length(1);
    expect(wrapper.findComponent(WaitingFor).element).eq(waitingFor.element);
    expect(waitingFor.props('waitingfor')).is.undefined;
    expect((waitingFor.element as HTMLElement).style.display).eq('none');
    expect(wrapper.find('[data-test=spectating]').exists()).is.true;
  });

  it('shows the last move of any player', async () => {
    const [player] = ownTurn.players;
    log = [new LogMessage(LogMessageType.DEFAULT, '${0} passed', [{type: LogMessageDataType.PLAYER, value: player.color as 'red'}])];
    const wrapper = createWrapper();

    await open(wrapper, 'now');

    expect(wrapper.find('[data-test=rival] h3').text()).eq('Last move');
  });

  it('reads the log as the spectator', async () => {
    createWrapper();
    await flushPromises();

    expect(requests).has.length(1);
    expect(requests[0]).includes('id=s-spectator-id');
  });

  it('follows the game', async () => {
    const wrapper = createWrapper();
    const view = toSpectator(ownTurn);

    await wrapper.setProps({playerView: {...view, game: {...view.game, generation: 9}}});

    expect(wrapper.find('[data-test=turn]').text()).includes('Generation 9');
  });

  it('leaves out the shortcut for the hand', async () => {
    const wrapper = createWrapper();

    window.dispatchEvent(new KeyboardEvent('keydown', {key: '?'}));
    const hand = new KeyboardEvent('keydown', {code: 'KeyD', cancelable: true});
    window.dispatchEvent(hand);

    expect(wrapper.find('[data-test=shortcuts]').text()).does.not.include('Go to the cards in hand');
    expect(hand.defaultPrevented).is.false;
  });
});
