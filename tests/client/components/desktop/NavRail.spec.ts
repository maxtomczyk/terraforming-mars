import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import NavRail from '@/client/components/desktop/NavRail.vue';
import {PanelTab} from '@/client/components/desktop/PanelTab';
import {globalConfig} from '../getLocalVue';

describe('NavRail', () => {
  function createWrapper(selected: PanelTab | undefined) {
    return shallowMount(NavRail, {
      ...globalConfig,
      props: {tabs: ['now', 'cards', 'players'], selected},
    });
  }

  for (const run of [
    {selected: 'cards', expected: ['false', 'true', 'false']},
    {selected: undefined, expected: ['false', 'false', 'false']},
  ] as const) {
    it('marks only the selected tab ' + JSON.stringify(run), () => {
      const buttons = createWrapper(run.selected).findAll('button');

      expect(buttons.map((button) => button.text())).deep.eq(['Now', 'Cards', 'Players']);
      expect(buttons.map((button) => button.attributes('aria-pressed'))).deep.eq(run.expected);
    });
  }

  it('reports the chosen tab', async () => {
    const wrapper = createWrapper('now');

    await wrapper.find('[data-test=players]').trigger('click');

    expect(wrapper.emitted('select')).deep.eq([['players']]);
  });
});
