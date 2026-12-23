import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import WaitingFor from '@/client/components/WaitingFor.vue';
import DesktopHome from '@/client/components/desktop/DesktopHome.vue';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {GameModel} from '@/common/models/GameModel';
import {PlayerInputModel} from '@/common/models/PlayerInputModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import {fakeGameModel, fakeGameOptionsModel, fakePlayerViewModel} from '../testHelpers';
import buying from './fixtures/buying.json';
import ownTurn from './fixtures/own-turn.json';
import placement from './fixtures/placement.json';

const PLACEMENT = placement.waitingFor as unknown as PlayerInputModel;
const BUYING = buying.waitingFor as unknown as PlayerInputModel;
const ACTION_MENU = ownTurn.waitingFor as unknown as PlayerInputModel;

describe('DesktopHome', () => {
  useFakeLocalStorage();

  beforeEach(() => {
    PreferencesManager.resetForTest();
  });
  afterEach(() => {
    global.localStorage.clear();
    PreferencesManager.resetForTest();
  });

  function view(overrides?: Partial<PlayerViewModel>): PlayerViewModel {
    return {...fakePlayerViewModel({game: fakeGameModel({name: 'Rdza'})}), ...overrides};
  }

  function createWrapper(playerView = view()) {
    return mount(DesktopHome, {
      ...globalConfig,
      global: {...globalConfig.global, stubs: {WaitingFor: true}},
      props: {playerView},
    });
  }

  type Wrapper = ReturnType<typeof createWrapper>;

  function selectedTab(wrapper: Wrapper): string | undefined {
    return wrapper.find('nav [aria-pressed=true]').attributes('data-test');
  }

  function isPanelVisible(wrapper: Wrapper): boolean {
    return wrapper.find<HTMLElement>('aside').element.style.display !== 'none';
  }

  it('shows the game name in the document title', () => {
    createWrapper();

    expect(document.title).to.contain('Rdza');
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

    PreferencesManager.INSTANCE.set('remove_background', true);
    await wrapper.vm.$nextTick();

    expect(wrapper.classes()).to.contain('desktop-home--plain');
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
});
