import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {getCardOrThrow, getCards} from '@/client/cards/ClientCardManifest';
import PointsBadge from '@/client/components/desktop/PointsBadge.vue';
import {CardName} from '@/common/cards/CardName';
import {globalConfig} from '../getLocalVue';

describe('PointsBadge', () => {
  function createWrapper(name: CardName) {
    return mount(PointsBadge, {...globalConfig, props: {card: {name}}});
  }

  for (const run of [
    {name: CardName.ASTEROID_MINING, expected: {text: '2', title: '2 VP'}},
    {name: CardName.NUCLEAR_ZONE, expected: {text: '-2', title: '−2 VP'}},
    {name: CardName.BIRDS, expected: {text: '1/', title: 'Victory Points'}},
    {name: CardName.ANTS, expected: {text: '1/2', title: 'Victory Points'}},
    {name: CardName.SEARCH_FOR_LIFE, expected: {text: '*:3', title: 'Victory Points'}},
  ]) {
    it('marks a card with points ' + JSON.stringify(run), () => {
      const wrapper = createWrapper(run.name);

      expect(wrapper.find('.card-points').text()).eq(run.expected.text);
      expect(wrapper.attributes('title')).eq(run.expected.title);
      expect(wrapper.attributes('aria-label')).eq(run.expected.title);
    });
  }

  it('shows nothing for a card without points', () => {
    expect(createWrapper(CardName.ALGAE).find('*').exists()).is.false;
  });

  it('shows nothing for zero points', () => {
    const {metadata} = getCardOrThrow(CardName.ALGAE);
    Object.assign(metadata, {victoryPoints: 0});
    try {
      expect(createWrapper(CardName.ALGAE).find('*').exists()).is.false;
    } finally {
      Reflect.deleteProperty(metadata, 'victoryPoints');
    }
  });

  it('marks exactly the cards that the full card marks', () => {
    for (const {name, metadata} of getCards(() => true)) {
      const wrapper = createWrapper(name);
      expect(wrapper.find('.card-points').exists(), name).eq(Boolean(metadata.victoryPoints));
      wrapper.unmount();
    }
  });
});
