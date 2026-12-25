import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import SpaceTarget from '@/client/components/desktop/SpaceTarget.vue';
import {globalConfig} from '../getLocalVue';

describe('SpaceTarget', () => {
  for (const selected of [false, true]) {
    it(`is a button with a name, selected ${selected}`, () => {
      const wrapper = mount(SpaceTarget, {...globalConfig, props: {label: 'Dawn City', selected}});

      // A native button is in the tab order and turns Enter and Space into a click.
      expect(wrapper.element.tagName).eq('BUTTON');
      expect(wrapper.attributes('tabindex')).is.undefined;
      expect(wrapper.attributes('aria-label')).eq('Dawn City');
      expect(wrapper.attributes('aria-pressed')).eq(String(selected));
    });
  }
});
