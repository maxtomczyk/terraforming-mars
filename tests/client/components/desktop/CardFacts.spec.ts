import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import CardFacts from '@/client/components/desktop/CardFacts.vue';
import {CardName} from '@/common/cards/CardName';
import {globalConfig} from '../getLocalVue';

// `CardDetailPanel.spec.ts` covers the rest.
describe('CardFacts', () => {
  it('shows what the card costs and does', () => {
    const wrapper = mount(CardFacts, {...globalConfig, props: {card: {name: CardName.ALGAE, calculatedCost: 8}}});

    expect(wrapper.find('[data-test=facts]').text()).eq('Cost 8 M€ instead of 10');
    expect(wrapper.find('[data-test=description]').text()).contains('Requires 5 ocean tiles.');
    expect(wrapper.find('[data-test=effects] .card-requirements').exists()).is.true;
    expect(wrapper.find('[data-test=tag]').attributes('alt')).eq('plant');
  });
});
