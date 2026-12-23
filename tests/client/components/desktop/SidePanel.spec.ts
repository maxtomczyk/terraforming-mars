import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {PanelTab} from '@/client/components/desktop/PanelTab';
import SidePanel from '@/client/components/desktop/SidePanel.vue';
import {globalConfig} from '../getLocalVue';

describe('SidePanel', () => {
  function createWrapper(tab: PanelTab) {
    return shallowMount(SidePanel, {
      ...globalConfig,
      props: {tab},
      slots: {
        prompt: '<input class="prompt">',
        default: '<div class="content"></div>',
      },
    });
  }

  it('shows the prompt on the first tab', async () => {
    const wrapper = createWrapper('now');

    expect(wrapper.find('h2').text()).eq('Now');
    expect(wrapper.find<HTMLElement>('[data-test=prompt]').element.style.display).eq('');
    expect(wrapper.find('.content').exists()).to.be.false;

    await wrapper.find('[data-test=hide]').trigger('click');
    expect(wrapper.emitted('hide')).to.have.length(1);
  });

  it('covers the prompt on other tabs without unmounting it', async () => {
    const wrapper = createWrapper('now');
    const prompt = wrapper.find('.prompt').element;

    await wrapper.setProps({tab: 'cards'});

    expect(wrapper.find('h2').text()).eq('Cards');
    expect(wrapper.find('.content').exists()).to.be.true;
    expect(wrapper.find('.prompt').element).eq(prompt);
    expect(wrapper.find<HTMLElement>('[data-test=prompt]').element.style.display).eq('none');

    await wrapper.find('[data-test=close]').trigger('click');
    expect(wrapper.emitted('close')).to.have.length(1);
  });

  it('starts at the top when something else is shown on the same tab', async () => {
    const wrapper = createWrapper('cards');
    const content = () => wrapper.find('[data-test=content]').element;
    const list = content();

    await wrapper.setProps({title: 'Ants'});

    expect(wrapper.find('h2').text()).eq('Ants');
    expect(content() === list).to.be.false;
  });
});
