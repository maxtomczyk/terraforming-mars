import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import {globalConfig} from '@tests/client/components/getLocalVue';
import App from '@/client/components/App.vue';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {CardName} from '@/common/cards/CardName';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {Phase} from '@/common/Phase';
import {useFakeLocalStorage} from './FakeLocalStorage';
import {fakeGameModel, fakePlayerViewModel, fakePublicPlayerModel, fakeSpectatorModel} from './testHelpers';

describe('App', () => {
  useFakeLocalStorage();

  beforeEach(() => {
    PreferencesManager.resetForTest();
  });
  afterEach(async () => {
    // `App` loads its screens lazily. A load still running when the spec ends fails the whole run.
    await vi.dynamicImportSettled();
    global.localStorage.clear();
    PreferencesManager.resetForTest();
  });

  /** A two-player game that the desktop game screen supports, unless `phase` is the end or this player has no corporation. */
  function createView(phase: Phase = Phase.ACTION, tableau = [{name: CardName.CREDICOR}]): PlayerViewModel {
    const thisPlayer = fakePublicPlayerModel({tableau});
    return fakePlayerViewModel({
      thisPlayer,
      players: [thisPlayer, fakePublicPlayerModel()],
      game: fakeGameModel({phase}),
    });
  }

  async function mountGame(playerView: PlayerViewModel) {
    const wrapper = shallowMount(App, globalConfig);
    await wrapper.setData({screen: 'player-home', playerView});
    return wrapper;
  }

  function shownHomes(wrapper: Awaited<ReturnType<typeof mountGame>>): Array<string> {
    return wrapper.findAll('.main-container > *').map((element) => element.element.tagName.toLowerCase());
  }

  it('mounts without errors', () => {
    const wrapper = shallowMount(App, globalConfig);
    expect(wrapper.exists()).to.be.true;
  });

  it('shows the desktop view by default', async () => {
    const wrapper = await mountGame(createView());

    expect(shownHomes(wrapper)).deep.eq(['desktop-home-stub']);
  });

  it('follows the desktop preference during a game', async () => {
    const wrapper = await mountGame(createView());

    PreferencesManager.INSTANCE.set('desktop_ui', true);
    await wrapper.vm.$nextTick();
    expect(shownHomes(wrapper)).deep.eq(['desktop-home-stub']);

    PreferencesManager.INSTANCE.set('desktop_ui', false);
    await wrapper.vm.$nextTick();
    expect(shownHomes(wrapper)).deep.eq(['player-home-stub']);
  });

  it('shows the desktop setup until the player has a corporation', async () => {
    const wrapper = await mountGame(createView(Phase.RESEARCH, []));
    expect(shownHomes(wrapper)).deep.eq(['desktop-setup-stub']);

    await wrapper.setData({playerView: createView(Phase.RESEARCH)});
    expect(shownHomes(wrapper)).deep.eq(['desktop-home-stub']);
  });

  it('shows the old setup when the desktop preference is off', async () => {
    PreferencesManager.INSTANCE.set('desktop_ui', false);
    const wrapper = await mountGame(createView(Phase.RESEARCH, []));

    expect(shownHomes(wrapper)).deep.eq(['player-home-stub']);
  });

  it('returns to the old view when the game ends', async () => {
    PreferencesManager.INSTANCE.set('desktop_ui', true);
    const wrapper = await mountGame(createView());
    expect(shownHomes(wrapper)).deep.eq(['desktop-home-stub']);

    await wrapper.setData({playerView: createView(Phase.END)});

    expect(shownHomes(wrapper)).deep.eq(['player-home-stub']);
  });

  for (const run of [
    {name: 'by default', phase: Phase.ACTION, desktopUi: true, expected: 'desktop-home-stub'},
    {name: 'when the desktop preference is off', phase: Phase.ACTION, desktopUi: false, expected: 'spectator-home-stub'},
    {name: 'when the game is over', phase: Phase.END, desktopUi: true, expected: 'spectator-home-stub'},
  ]) {
    it('shows a spectator the right view ' + run.name, async () => {
      PreferencesManager.INSTANCE.set('desktop_ui', run.desktopUi);
      const wrapper = shallowMount(App, globalConfig);

      await wrapper.setData({screen: 'spectator-home', spectator: {...fakeSpectatorModel(), game: fakeGameModel({phase: run.phase})}});

      expect(shownHomes(wrapper)).deep.eq([run.expected]);
    });
  }
});
