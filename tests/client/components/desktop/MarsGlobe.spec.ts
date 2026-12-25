import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import MarsGlobe from '@/client/components/desktop/MarsGlobe.vue';
import {TerraformingLook} from '@/client/components/desktop/TerraformingLook';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';

describe('MarsGlobe', () => {
  useFakeLocalStorage();

  afterEach(() => {
    PreferencesManager.INSTANCE.set('desktop_animations', true);
  });

  function createWrapper(greening: number) {
    return mount(MarsGlobe, {...globalConfig, props: {greening}});
  }

  it('has only red dust over the picture at 0', () => {
    const wrapper = createWrapper(0);

    expect(wrapper.find('[data-test=planet]').attributes('href')).eq('assets/board/mars-large.png');
    expect(wrapper.find('[data-test=planet]').classes()).is.empty;
    expect(wrapper.find('[data-test=greening]').exists()).to.be.false;
    expect(wrapper.find('[data-test=clouds]').exists()).to.be.false;
    expect((wrapper.element as HTMLElement).style.getPropertyValue('--dust')).eq('1');
  });

  for (const greening of [0.41, 1]) {
    it(`draws the greening over the picture at ${greening}`, () => {
      const wrapper = createWrapper(greening);

      const {style} = wrapper.element as HTMLElement;
      expect(style.getPropertyValue('--terra')).eq(String(greening));
      expect(style.getPropertyValue('--air')).eq(String(TerraformingLook.at(greening)['--air']));
      expect(wrapper.find('[data-test=planet]').classes()).deep.eq(['mars-globe-saturated']);
      expect(wrapper.findAll('[data-test=greening]')).has.length(3);
      expect(wrapper.find('[data-test=clouds]').exists()).to.be.true;
    });
  }

  it('refers only to masks, clips and gradients that it has', () => {
    const wrapper = createWrapper(1);
    const references = Array.from(wrapper.html().matchAll(/url\(#([\w-]+)\)/g), (match) => match[1]);

    expect(references).has.length(3);
    for (const id of references) {
      expect(wrapper.find(`#${id}`).exists(), id).to.be.true;
    }
  });

  it('stands still without desktop animations, but still shows the terraforming level', async () => {
    const wrapper = createWrapper(0);
    expect(wrapper.classes()).does.not.contain('mars-globe--still');

    PreferencesManager.INSTANCE.set('desktop_animations', false);
    await wrapper.setProps({greening: 1});

    expect(wrapper.classes()).to.contain('mars-globe--still');
    expect((wrapper.element as HTMLElement).style.getPropertyValue('--air')).eq('1');
    expect(wrapper.find('[data-test=clouds]').exists()).to.be.true;
  });
});
