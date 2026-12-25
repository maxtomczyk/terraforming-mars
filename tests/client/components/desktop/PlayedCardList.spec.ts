import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import Card from '@/client/components/card/Card.vue';
import PlayedCardList from '@/client/components/desktop/PlayedCardList.vue';
import {CardName} from '@/common/cards/CardName';
import {globalConfig} from '../getLocalVue';
import {fakePublicPlayerModel} from '../testHelpers';

// `CardsPanel.spec.ts` covers the filters and the contents of the rows.
describe('PlayedCardList', () => {
  it('shows the cards of the given player', async () => {
    const player = {
      ...fakePublicPlayerModel({color: 'green'}),
      tableau: [{name: CardName.THARSIS_REPUBLIC}, {name: CardName.ANTS, resources: 3}],
      actionsThisGeneration: [CardName.ANTS],
    };
    const wrapper = mount(PlayedCardList, {...globalConfig, props: {player, filter: 'all'}});
    expect(wrapper.findAll('.desktop-item').map((item) => item.attributes('data-test'))).deep.eq([CardName.THARSIS_REPUBLIC, CardName.ANTS]);

    await wrapper.find(`[data-test="${CardName.ANTS}"] button`).trigger('click');

    expect(wrapper.findComponent(Card).props()).includes({actionUsed: true, cubeColor: 'green'});
  });
});
