import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import MarsGlobe from '@/client/components/desktop/MarsGlobe.vue';
import {globalConfig} from '../getLocalVue';

describe('MarsGlobe', () => {
  function createWrapper(greening: number) {
    return mount(MarsGlobe, {...globalConfig, props: {greening}});
  }

  it('leaves the picture as it is at 0', () => {
    const wrapper = createWrapper(0);

    expect(wrapper.find('[data-test=planet]').attributes('href')).eq('assets/board/mars-large.png');
    expect(wrapper.find('[data-test=planet]').classes()).is.empty;
    expect(wrapper.find('[data-test=greening]').exists()).to.be.false;
  });

  for (const greening of [0.41, 1]) {
    it(`draws the greening over the picture at ${greening}`, () => {
      const wrapper = createWrapper(greening);

      expect((wrapper.element as SVGElement).style.getPropertyValue('--terra')).eq(String(greening));
      expect(wrapper.find('[data-test=planet]').classes()).deep.eq(['mars-globe-saturated']);
      expect(wrapper.findAll('[data-test=greening]')).has.length(4);
    });
  }

  it('refers only to masks, clips and gradients that it has', () => {
    const wrapper = createWrapper(1);
    const references = Array.from(wrapper.html().matchAll(/url\(#([\w-]+)\)/g), (match) => match[1]);

    expect(references).has.length(4);
    for (const id of references) {
      expect(wrapper.find(`#${id}`).exists(), id).to.be.true;
    }
  });
});
