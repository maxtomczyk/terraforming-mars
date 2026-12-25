import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import DustBackground from '@/client/components/desktop/DustBackground.vue';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';

describe('DustBackground', () => {
  useFakeLocalStorage();

  afterEach(() => {
    PreferencesManager.INSTANCE.set('desktop_animations', true);
  });

  function createWrapper(greening: number) {
    return mount(DustBackground, {...globalConfig, props: {greening}});
  }

  it('is ignored by assistive technology', () => {
    expect(createWrapper(0).attributes('aria-hidden')).eq('true');
  });

  it('has clouds only once terraforming started', async () => {
    const wrapper = createWrapper(0);
    expect(wrapper.find('.dust-background-clouds').exists()).to.be.false;

    await wrapper.setProps({greening: 0.02});
    expect(wrapper.find('.dust-background-clouds').exists()).to.be.true;
  });

  it('changes with the terraforming level', async () => {
    const wrapper = createWrapper(0);
    const {style} = wrapper.element as HTMLElement;
    const values = () => ['--dust', '--clouds', '--air'].map((name) => style.getPropertyValue(name));
    expect(values()).deep.eq(['1', '0', '0']);

    await wrapper.setProps({greening: 1});
    expect(values()).deep.eq(['0', '1', '1']);
  });

  it('stands still without desktop animations, but still shows the terraforming level', async () => {
    const wrapper = createWrapper(0);
    expect(wrapper.classes()).does.not.contain('dust-background--still');

    PreferencesManager.INSTANCE.set('desktop_animations', false);
    await wrapper.setProps({greening: 1});

    expect(wrapper.classes()).to.contain('dust-background--still');
    expect((wrapper.element as HTMLElement).style.getPropertyValue('--air')).eq('1');
    expect(wrapper.find('.dust-background-clouds').exists()).to.be.true;
  });
});
