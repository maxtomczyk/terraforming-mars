import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {vi} from 'vitest';
import Card from '@/client/components/card/Card.vue';
import CompactCard from '@/client/components/desktop/CompactCard.vue';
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

  it('groups corporations, preludes, blue, green and event cards', () => {
    // Played in the order below, listed here scrambled on purpose.
    const player = {
      ...fakePublicPlayerModel({color: 'green'}),
      tableau: [
        {name: CardName.AEROBRAKED_AMMONIA_ASTEROID},
        {name: CardName.TARDIGRADES},
        {name: CardName.ACQUIRED_SPACE_AGENCY},
        {name: CardName.CAPITAL},
        {name: CardName.THARSIS_REPUBLIC},
      ],
      actionsThisGeneration: [],
    };
    const wrapper = mount(PlayedCardList, {...globalConfig, props: {player, filter: 'all'}});
    expect(wrapper.findAll('.desktop-item').map((item) => item.attributes('data-test')))
      .deep.eq([
        CardName.THARSIS_REPUBLIC,
        CardName.ACQUIRED_SPACE_AGENCY,
        CardName.TARDIGRADES,
        CardName.CAPITAL,
        CardName.AEROBRAKED_AMMONIA_ASTEROID,
      ]);
  });

  it('shows a grid of cards when wide', async () => {
    // jsdom has no layout, so it has no `ResizeObserver` either.
    vi.stubGlobal('ResizeObserver', class {
      public observe() {}
      public disconnect() {}
    });
    const player = {
      ...fakePublicPlayerModel({color: 'green'}),
      tableau: [{name: CardName.THARSIS_REPUBLIC}, {name: CardName.ANTS, resources: 3}],
      actionsThisGeneration: [CardName.ANTS],
    };
    const wrapper = mount(PlayedCardList, {...globalConfig, props: {player, filter: 'all', wide: true}});
    const cards = wrapper.findAllComponents(CompactCard);
    expect(cards.map((card) => card.props('card').name)).deep.eq([CardName.THARSIS_REPUBLIC, CardName.ANTS]);
    expect(wrapper.findAll('.desktop-card')).has.length(2);
    expect(cards[1].find('[data-test="status"]').text()).eq('Already used in this generation');
    expect(wrapper.findComponent(Card).exists()).is.false;

    await cards[1].trigger('click');

    expect(wrapper.findComponent(Card).props()).includes({actionUsed: true, cubeColor: 'green'});
    vi.unstubAllGlobals();
  });
});
