import {expect} from 'chai';
import {SORT_OPTIONS, sortCards} from '@/client/utils/SortOrder';
import {CardName} from '@/common/cards/CardName';
import {CardModel} from '@/common/models/CardModel';

describe('SortOrder', () => {
  const PLAYABLE: Partial<Record<CardName, boolean>> = {
    [CardName.COMET]: false,
    [CardName.ALGAE]: true,
    [CardName.BIRDS]: false,
    [CardName.TREES]: true,
  };
  const CARDS: ReadonlyArray<CardModel> = [
    {name: CardName.COMET},
    {name: CardName.DONATION}, // Not known
    {name: CardName.TREES},
    {name: CardName.BIRDS},
    {name: CardName.ALGAE},
  ];

  for (const run of [
    {reversed: false, expected: [CardName.TREES, CardName.ALGAE, CardName.DONATION, CardName.COMET, CardName.BIRDS]},
    {reversed: true, expected: [CardName.COMET, CardName.BIRDS, CardName.DONATION, CardName.TREES, CardName.ALGAE]},
  ]) {
    it('sorts by playable and keeps the order of ties, reversed: ' + run.reversed, () => {
      const sorted = sortCards(CARDS, {key: 'playable', reversed: run.reversed}, (card) => PLAYABLE[card.name]);

      expect(sorted.map((card) => card.name)).deep.eq(run.expected);
    });
  }

  it('keeps the order when it is not known what is playable', () => {
    expect(sortCards(CARDS, {key: 'playable', reversed: false})).deep.eq(CARDS);
  });

  it('does not offer the playable sort in the old view', () => {
    expect(SORT_OPTIONS.map((option) => option.key)).deep.eq(['cost', 'type', 'resource', 'vp']);
  });
});
