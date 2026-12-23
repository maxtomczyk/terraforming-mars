import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import DesktopHome from '@/client/components/desktop/DesktopHome.vue';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import {fakeGameModel, fakePlayerViewModel} from '../testHelpers';

describe('DesktopHome', () => {
  useFakeLocalStorage();

  beforeEach(() => {
    PreferencesManager.resetForTest();
  });
  afterEach(() => {
    global.localStorage.clear();
    PreferencesManager.resetForTest();
  });

  function createWrapper() {
    return shallowMount(DesktopHome, {
      ...globalConfig,
      props: {playerView: fakePlayerViewModel({game: fakeGameModel({name: 'Rdza'})})},
    });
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
});
