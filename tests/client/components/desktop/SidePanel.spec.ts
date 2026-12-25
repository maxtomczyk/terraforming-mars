import {flushPromises, shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import {PanelTab} from '@/client/components/desktop/PanelTab';
import SidePanel from '@/client/components/desktop/SidePanel.vue';
import {globalConfig} from '../getLocalVue';
import {fadesOf, FakeResizeObserver, setLayout} from './FakeScrollList';

describe('SidePanel', () => {
  beforeEach(() => {
    FakeResizeObserver.install();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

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

  for (const tab of ['now', 'cards'] as const) {
    it('closes as a whole when it is a drawer: ' + tab, async () => {
      const wrapper = createWrapper(tab);
      await wrapper.setProps({drawer: true});
      expect(wrapper.find('[data-test=hide]').exists()).to.be.false;

      await wrapper.find('[data-test=close]').trigger('click');

      expect(wrapper.emitted('hide')).to.have.length(1);
      expect(wrapper.emitted('close')).to.be.undefined;
    });
  }

  it('offers the full width, except as a drawer', async () => {
    const wrapper = createWrapper('cards');
    const expand = wrapper.find('[data-test=expand]');
    expect(expand.attributes('aria-pressed')).eq('false');

    await expand.trigger('click');
    expect(wrapper.emitted('toggleExpanded')).to.have.length(1);
    await wrapper.setProps({expanded: true});
    expect(expand.attributes('aria-pressed')).eq('true');

    await wrapper.setProps({drawer: true});
    expect(wrapper.find('[data-test=expand]').exists()).to.be.false;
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

  for (const run of [
    {tab: 'now', list: 'prompt', contents: '.prompt'},
    {tab: 'cards', list: 'content', contents: '.content'},
  ] as const) {
    it('fades the sides on which there is more: ' + run.tab, async () => {
      const wrapper = createWrapper(run.tab);
      const list = wrapper.find(`[data-test=${run.list}]`).element;
      const contents = wrapper.find(run.contents).element;

      setLayout(list, {scrollTop: 0, clientHeight: 300, scrollHeight: 300});
      await FakeResizeObserver.resize(list);
      expect(fadesOf(list)).deep.eq({before: false, after: false});

      // Only the contents grow. The list itself keeps its size.
      setLayout(list, {scrollHeight: 900});
      await FakeResizeObserver.resize(contents);
      expect(fadesOf(list)).deep.eq({before: false, after: true});

      setLayout(list, {scrollTop: 200});
      await wrapper.find(`[data-test=${run.list}]`).trigger('scroll');
      expect(fadesOf(list)).deep.eq({before: true, after: true});

      setLayout(list, {scrollTop: 600});
      await wrapper.find(`[data-test=${run.list}]`).trigger('scroll');
      expect(fadesOf(list)).deep.eq({before: true, after: false});

      setLayout(list, {scrollTop: 0, clientHeight: 900});
      await FakeResizeObserver.resize(list);
      expect(fadesOf(list)).deep.eq({before: false, after: false});
    });
  }

  it('follows contents that are added later', async () => {
    const wrapper = createWrapper('now');
    const list = wrapper.find('[data-test=prompt]').element;
    const added = document.createElement('div');

    list.append(added);
    await flushPromises();

    expect(FakeResizeObserver.isObserved(added)).to.be.true;
  });

  it('starts without a fade when something else is shown, and lets go of the old list', async () => {
    const wrapper = createWrapper('cards');
    const list = wrapper.find('[data-test=content]').element;
    await flushPromises();
    setLayout(list, {scrollTop: 200, clientHeight: 300, scrollHeight: 900});
    await FakeResizeObserver.resize(list);
    expect(fadesOf(list)).deep.eq({before: true, after: true});

    await wrapper.setProps({tab: 'goals'});
    await flushPromises();

    const newList = wrapper.find('[data-test=content]').element;
    expect(fadesOf(newList)).deep.eq({before: false, after: false});
    expect(FakeResizeObserver.isObserved(newList)).to.be.true;
    expect(FakeResizeObserver.isObserved(list)).to.be.false;

    // Takes the list off the page.
    await wrapper.setProps({tab: 'now'});
    await flushPromises();
    expect(FakeResizeObserver.isObserved(newList)).to.be.false;

    const prompt = wrapper.find('[data-test=prompt]').element;
    expect(FakeResizeObserver.isObserved(prompt)).to.be.true;
    wrapper.unmount();
    expect(FakeResizeObserver.isObserved(prompt)).to.be.false;
  });
});
