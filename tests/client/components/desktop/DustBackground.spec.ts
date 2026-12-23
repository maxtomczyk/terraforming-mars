import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import DustBackground from '@/client/components/desktop/DustBackground.vue';
import {globalConfig} from '../getLocalVue';

describe('DustBackground', () => {
  it('is two layers that assistive technology ignores', () => {
    const wrapper = mount(DustBackground, globalConfig);

    expect(wrapper.attributes('aria-hidden')).eq('true');
    expect(wrapper.findAll('.dust-background-layer')).has.length(2);
  });
});
