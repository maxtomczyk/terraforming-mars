import {flushPromises, mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import PlayerInputFactory from '@/client/components/PlayerInputFactory.vue';
import SelectSpace from '@/client/components/SelectSpace.vue';
import WaitingFor from '@/client/components/WaitingFor.vue';
import CardDetailPanel from '@/client/components/desktop/CardDetailPanel.vue';
import DesktopHome from '@/client/components/desktop/DesktopHome.vue';
import HandBar from '@/client/components/desktop/HandBar.vue';
import MarsMap from '@/client/components/desktop/MarsMap.vue';
import PlayerChip from '@/client/components/desktop/PlayerChip.vue';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {useFakeDialog} from '../FakeDialog';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import buying from './fixtures/buying.json';
import ownTurn from './fixtures/own-turn.json';
import placement from './fixtures/placement.json';
import rivalsTurn from './fixtures/rivals-turn.json';
import {toSpectator} from './toSpectator';

describe('DesktopHome on a phone', () => {
  useFakeLocalStorage();
  useFakeDialog();

  beforeEach(() => {
    PreferencesManager.resetForTest();
    resize(390, 844);
    // jsdom has neither of these.
    vi.stubGlobal('matchMedia', () => ({matches: false}));
    vi.stubGlobal('ResizeObserver', class {
      public observe() {}
      public disconnect() {}
    });
    Element.prototype.scrollIntoView = () => {};
  });
  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
    global.localStorage.clear();
    PreferencesManager.resetForTest();
    vi.unstubAllGlobals();
  });

  function resize(width: number, height: number) {
    vi.stubGlobal('innerWidth', width);
    vi.stubGlobal('innerHeight', height);
    window.dispatchEvent(new Event('resize'));
  }

  /** Mounts a recorded game with nothing replaced but the server, whose requests are returned. */
  function createGame(fixture: unknown) {
    const requests: Array<unknown> = [];
    vi.stubGlobal('fetch', async (_url: string, options?: {method?: string, body?: unknown}) => {
      if (options?.method === 'POST') {
        requests.push(JSON.parse(String(options.body)));
        return {ok: false, status: 403};
      }
      return {ok: true, json: async () => []};
    });
    const wrapper = mount(DesktopHome, {
      ...globalConfig,
      global: {
        ...globalConfig.global,
        components: {PlayerInputFactory},
        mocks: {
          componentsVisibility: {},
          getVisibilityState: () => true,
          setVisibilityState: () => {},
          isServerSideRequestInProgress: false,
          updatePlayer: async () => false,
        },
      },
      props: {playerView: structuredClone(fixture) as PlayerViewModel},
      attachTo: document.body,
    });
    return {wrapper, requests};
  }

  type Wrapper = ReturnType<typeof createGame>['wrapper'];

  /** The tab in the open drawer. `undefined` while it is closed. */
  function openTab(wrapper: Wrapper): string | undefined {
    const pressed = wrapper.find('nav [aria-pressed=true]');
    expect(wrapper.find('aside').classes('desktop-drawer--closed')).eq(!pressed.exists());
    return pressed.exists() ? pressed.attributes('data-test') : undefined;
  }

  function isHandVisible(wrapper: Wrapper): boolean {
    return wrapper.find<HTMLElement>('footer').element.style.display !== 'none';
  }

  async function tap(wrapper: Wrapper, selector: string) {
    await wrapper.find(selector).trigger('click');
    await flushPromises();
  }

  /** The recorded turn, in which the player can also plant a greenery. */
  function withGreenery() {
    const convertPlants = {type: 'space', title: 'Convert ${0} plants into greenery', buttonLabel: 'Save', spaces: ['16', '17']};
    return {...ownTurn, waitingFor: {...ownTurn.waitingFor, options: [convertPlants, ...ownTurn.waitingFor.options]}};
  }

  for (const run of [
    {width: 390, height: 844, phone: true, folded: false},
    {width: 375, height: 667, phone: true, folded: true},
    {width: 430, height: 932, phone: true, folded: false},
    {width: 760, height: 1000, phone: false, folded: false},
    {width: 1440, height: 700, phone: false, folded: false},
  ]) {
    it('chooses the layout ' + JSON.stringify(run), () => {
      resize(run.width, run.height);
      const {wrapper} = createGame(ownTurn);

      expect(wrapper.classes('desktop-home--phone')).eq(run.phone);
      expect(document.documentElement.classList.contains('desktop-ui--phone')).eq(run.phone);
      expect(wrapper.find('aside').classes('desktop-drawer')).eq(run.phone);
      expect(wrapper.findComponent(MarsMap).props('zoomable')).eq(run.phone);
      expect(wrapper.findComponent(HandBar).props('alwaysFolded')).eq(run.folded);

      wrapper.unmount();
      expect(document.documentElement.classList.contains('desktop-ui--phone')).is.false;
    });
  }

  it('has the buttons of the turn in the header, once', async () => {
    const {wrapper, requests} = createGame(ownTurn);
    expect(wrapper.findAll('[data-test=end-turn]')).has.length(1);

    await tap(wrapper, 'header [data-test=end-turn]');

    const index = ownTurn.waitingFor.options.findIndex(({title}) => title === 'End Turn');
    expect(requests).deep.eq([{requestId: ownTurn.requestId, type: 'or', index, response: {type: 'option'}}]);
  });

  it('starts with the drawer closed, and the hand in sight', () => {
    const {wrapper} = createGame(ownTurn);

    expect(openTab(wrapper)).is.undefined;
    expect(isHandVisible(wrapper)).is.true;
  });

  it('opens the drawer from the bottom bar, and closes it with the same button or its own', async () => {
    const {wrapper} = createGame(ownTurn);
    const prompt = wrapper.findComponent(WaitingFor).element;

    for (const tab of ['now', 'cards', 'actions', 'colonies', 'politics', 'goals', 'players']) {
      await tap(wrapper, `nav [data-test=${tab}]`);
      expect(openTab(wrapper)).eq(tab);
      expect(isHandVisible(wrapper)).is.false;

      await tap(wrapper, `nav [data-test=${tab}]`);
      expect(openTab(wrapper)).is.undefined;
      expect(isHandVisible(wrapper)).is.true;

      await tap(wrapper, `nav [data-test=${tab}]`);
      await tap(wrapper, 'aside [data-test=close]');
      expect(openTab(wrapper)).is.undefined;
    }
    // It polls the server, so it has to stay.
    expect(wrapper.findComponent(WaitingFor).element === prompt).is.true;
  });

  it('goes from one tab to another without closing the drawer', async () => {
    const {wrapper} = createGame(ownTurn);
    await tap(wrapper, 'nav [data-test=goals]');

    await wrapper.findComponent(PlayerChip).trigger('click');

    expect(openTab(wrapper)).eq('players');
  });

  it('shows a card from the hand in the drawer, then the list, then the hand', async () => {
    const {wrapper} = createGame(ownTurn);

    await tap(wrapper, '.desktop-hand-card');
    expect(openTab(wrapper)).eq('cards');
    expect(wrapper.findComponent(CardDetailPanel).exists()).is.true;

    await tap(wrapper, 'nav [data-test=cards]');
    expect(openTab(wrapper)).eq('cards');
    expect(wrapper.findComponent(CardDetailPanel).exists()).is.false;

    await tap(wrapper, 'nav [data-test=cards]');
    expect(openTab(wrapper)).is.undefined;

    // After closing the details with the button, the same card opens again.
    await tap(wrapper, '.desktop-hand-card');
    await tap(wrapper, 'aside [data-test=close]');
    expect(wrapper.find('.desktop-hand-card').attributes('aria-pressed')).eq('false');
    await tap(wrapper, '.desktop-hand-card');
    expect(wrapper.findComponent(CardDetailPanel).exists()).is.true;
  });

  it('opens the drawer for a new decision, and for one that is there from the start', async () => {
    const waitingFor = {type: 'or', title: 'Select one option', buttonLabel: 'Save', options: [{type: 'option', title: 'A', buttonLabel: 'A'}, {type: 'option', title: 'B', buttonLabel: 'B'}]};
    const decision = {...rivalsTurn, waitingFor, requestId: 'new'};
    const {wrapper} = createGame(rivalsTurn);
    expect(openTab(wrapper)).is.undefined;

    await wrapper.setProps({playerView: structuredClone(decision) as unknown as PlayerViewModel});
    expect(openTab(wrapper)).eq('now');

    await tap(wrapper, 'aside [data-test=close]');
    await tap(wrapper, '[data-test=decision]');
    expect(openTab(wrapper)).eq('now');
    wrapper.unmount();

    expect(openTab(createGame(decision).wrapper)).eq('now');
  });

  it('opens the window for buying cards', () => {
    const {wrapper} = createGame(buying);

    expect(wrapper.find<HTMLDialogElement>('[data-test=buy-cards]').element.open).is.true;
  });

  it('leaves the screen to the map while the player places a tile', async () => {
    const {wrapper, requests} = createGame(placement);
    await flushPromises();
    expect(openTab(wrapper)).is.undefined;
    expect(isHandVisible(wrapper)).is.false;
    expect(wrapper.find('[data-test=placing]').text()).eq('Select space for city tile');
    // Said once, and the server doesn't let the player take it back.
    expect(wrapper.find('.mars-map [data-test=message]').exists()).is.false;
    expect(wrapper.find('[data-test=cancel-placing]').exists()).is.false;

    // Another tab may cover the prompt, whose window asks for confirmation.
    await tap(wrapper, 'nav [data-test=cards]');
    expect(openTab(wrapper)).eq('cards');
    await tap(wrapper, '[aria-label="Select space C3"]');
    expect(openTab(wrapper)).is.undefined;
    expect(wrapper.find<HTMLElement>('[data-test=prompt]').element.style.display).eq('');
    const dialog = wrapper.findComponent(SelectSpace).find<HTMLDialogElement>('dialog');
    expect(dialog.element.open).is.true;
    // `v-show` would hide the window along with the drawer.
    expect(wrapper.find<HTMLElement>('aside').element.style.display).eq('');

    await dialog.find('.btn-primary').trigger('click');
    await flushPromises();
    expect(requests).deep.eq([{requestId: placement.requestId, type: 'space', spaceId: '16'}]);

    await wrapper.setProps({playerView: structuredClone(rivalsTurn) as unknown as PlayerViewModel});
    expect(isHandVisible(wrapper)).is.true;
  });

  it('closes the drawer when an action needs a space, which can be cancelled', async () => {
    const {wrapper, requests} = createGame(withGreenery());
    const targets = () => wrapper.findAll('.desktop-map [data-test=target]').length;
    await tap(wrapper, 'nav [data-test=actions]');

    await tap(wrapper, '[data-test=plants] [data-test=button]');
    expect(openTab(wrapper)).is.undefined;
    expect(targets()).eq(2);

    await tap(wrapper, '[data-test=cancel-placing]');
    expect(targets()).eq(0);
    expect(openTab(wrapper)).is.undefined;
    expect(isHandVisible(wrapper)).is.true;
    expect(requests).is.empty;

    await tap(wrapper, 'nav [data-test=actions]');
    await tap(wrapper, '[data-test=plants] [data-test=button]');
    await wrapper.find('.desktop-map [data-test=target]').trigger('click');
    await flushPromises();
    expect(openTab(wrapper)).is.undefined;
    await wrapper.findComponent(SelectSpace).find('dialog .btn-primary').trigger('click');
    await flushPromises();
    expect(requests).deep.eq([{requestId: ownTurn.requestId, type: 'or', index: 0, response: {type: 'space', spaceId: '16'}}]);
  });

  it('keeps the focus on the confirmation of a space while the drawer closes', async () => {
    const {wrapper} = createGame(placement);
    await tap(wrapper, 'nav [data-test=cards]');
    const dialog = wrapper.findComponent(SelectSpace).find<HTMLDialogElement>('dialog');
    const button = dialog.find('button').element;
    // Browsers focus the first control.
    dialog.element.showModal = () => {
      dialog.element.open = true;
      button.focus();
    };
    const target = wrapper.find<HTMLElement>('[aria-label="Select space C3"]');
    target.element.focus();

    await target.trigger('click');
    await flushPromises();

    expect(openTab(wrapper)).is.undefined;
    expect(document.activeElement === button).is.true;
  });

  it('moves the focus out of a drawer that closes', async () => {
    const {wrapper} = createGame(ownTurn);
    await tap(wrapper, 'nav [data-test=goals]');
    const close = wrapper.find<HTMLElement>('aside [data-test=close]');
    close.element.focus();

    await close.trigger('click');
    await flushPromises();

    expect(wrapper.find('nav').element.contains(document.activeElement)).is.true;
  });

  it('opens and closes the drawer without an animation if the player turned those off', async () => {
    const {wrapper} = createGame(ownTurn);
    expect(wrapper.find('aside').classes('desktop-drawer--still')).is.false;

    PreferencesManager.INSTANCE.set('desktop_animations', false);
    await wrapper.vm.$nextTick();

    expect(wrapper.find('aside').classes('desktop-drawer--still')).is.true;
    expect(wrapper.find('.mars-globe').classes('mars-globe--still')).is.true;
    expect(wrapper.find('.dust-background').classes('dust-background--still')).is.true;
  });

  it('changes the layout when the phone is turned, with the same prompt', async () => {
    const {wrapper} = createGame(ownTurn);
    const prompt = wrapper.findComponent(WaitingFor).element;

    resize(844, 390);
    await wrapper.vm.$nextTick();
    expect(wrapper.classes('desktop-home--phone')).is.false;
    expect(openTab(wrapper)).eq('now');
    expect(wrapper.find('footer [data-test=end-turn]').exists()).is.true;

    resize(390, 844);
    await wrapper.vm.$nextTick();
    expect(wrapper.classes('desktop-home--phone')).is.true;
    expect(openTab(wrapper)).is.undefined;
    expect(wrapper.findComponent(WaitingFor).element === prompt).is.true;
  });

  it('is there for spectators too', async () => {
    const {wrapper} = createGame(toSpectator(ownTurn));
    expect(wrapper.classes('desktop-home--phone')).is.true;
    expect(openTab(wrapper)).is.undefined;

    await tap(wrapper, 'nav [data-test=players]');
    expect(openTab(wrapper)).eq('players');
  });
});
