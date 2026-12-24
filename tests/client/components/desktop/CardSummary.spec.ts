import {expect} from 'chai';
import {getCards} from '@/client/cards/ClientCardManifest';
import {CardSummary} from '@/client/components/desktop/CardSummary';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {CardName} from '@/common/cards/CardName';
import {CardType} from '@/common/cards/CardType';
import {Tag} from '@/common/cards/Tag';
import {useFakeLocalStorage} from '../FakeLocalStorage';

describe('CardSummary', () => {
  useFakeLocalStorage();

  beforeEach(() => {
    PreferencesManager.resetForTest();
  });
  afterEach(() => {
    PreferencesManager.resetForTest();
  });

  for (const run of [
    {name: CardName.ANTS, calculatedCost: 7, expected: {cost: 7, baseCost: 9, price: '7 M€'}},
    {name: CardName.ANTS, calculatedCost: 9, expected: {cost: 9, baseCost: undefined, price: '9 M€'}},
    {name: CardName.ANTS, calculatedCost: undefined, expected: {cost: 9, baseCost: undefined, price: '9 M€'}},
    {name: CardName.THARSIS_REPUBLIC, calculatedCost: undefined, expected: {cost: undefined, baseCost: undefined, price: 'Corporation'}},
    {name: CardName.DONATION, calculatedCost: undefined, expected: {cost: undefined, baseCost: undefined, price: 'Prelude'}},
    {name: CardName.HAL9000, calculatedCost: undefined, expected: {cost: undefined, baseCost: undefined, price: 'CEO'}},
  ]) {
    it('has a price ' + JSON.stringify(run), () => {
      const {cost, baseCost, price} = new CardSummary({name: run.name, calculatedCost: run.calculatedCost});
      expect({cost, baseCost, price}).deep.eq(run.expected);
    });
  }

  it('hides discounts if the player prefers that', () => {
    PreferencesManager.INSTANCE.set('hide_discount_on_cards', true);

    expect(new CardSummary({name: CardName.ANTS, calculatedCost: 7}).price).eq('9 M€');
  });

  for (const run of [
    {card: {name: CardName.ALGAE}, expected: {tags: [Tag.PLANT], icon: 'assets/tags/plant.png'}},
    {card: {name: CardName.COMET}, expected: {tags: [Tag.SPACE, Tag.EVENT], icon: 'assets/tags/space.png'}},
    {card: {name: CardName.LOCAL_HEAT_TRAPPING}, expected: {tags: [Tag.EVENT], icon: 'assets/tags/event.png'}},
    {card: {name: CardName.DONATION}, expected: {tags: [], icon: 'assets/tags/empty.png'}},
    {card: {name: CardName.LOBBY_HALLS, cloneTag: Tag.EARTH}, expected: {tags: [Tag.EARTH, Tag.BUILDING], icon: 'assets/tags/earth.png'}},
  ]) {
    it('has the tags ' + JSON.stringify(run), () => {
      const {tags, icon} = new CardSummary(run.card);
      expect({tags, icon}).deep.eq(run.expected);
    });
  }

  for (const run of [
    {card: {name: CardName.ALGAE, resources: 0}, expected: undefined},
    {card: {name: CardName.ANTS}, expected: 'On this card: 0'},
    {card: {name: CardName.ANTS, resources: 3}, expected: 'On this card: 3'},
    {card: {name: CardName.ALGAE, resources: 4, isSelfReplicatingRobotsCard: true}, expected: 'On this card: 4'},
  ]) {
    it('counts the resources ' + JSON.stringify(run), () => {
      expect(new CardSummary(run.card).resources).eq(run.expected);
    });
  }

  for (const run of [
    {name: CardName.TECTONIC_STRESS_POWER, expected: '1 VP'},
    {name: CardName.NUCLEAR_ZONE, expected: '−2 VP'},
    {name: CardName.ANTS, expected: undefined}, // Depends on its microbes.
    {name: CardName.ALGAE, expected: undefined},
  ]) {
    it('tells the points only when they are fixed ' + JSON.stringify(run), () => {
      expect(new CardSummary({name: run.name}).points).eq(run.expected);
    });
  }

  it('tells actions, effects and the rest apart', () => {
    const ants = new CardSummary({name: CardName.ANTS});
    expect(ants.actions).deep.eq(['Action: Remove 1 microbe from any card to add 1 to this card.']);
    expect(ants.actionsAndEffects).deep.eq(ants.actions);
    expect(ants.description).eq('Requires 4% oxygen.');

    const catapult = new CardSummary({name: CardName.EARTH_CATAPULT});
    expect(catapult.actions).is.empty;
    expect(catapult.actionsAndEffects).deep.eq(['Effect: When you play a card, you pay 2 M€ less for it.']);
  });

  it('finds a description between the symbols', () => {
    expect(new CardSummary({name: CardName.RED_APPEASEMENT}).description).eq(
      'Requires that Reds are ruling or that you have 2 delegates there, AND THAT NO OTHER PLAYER HAS PASSED. ' +
      'Increase M€ production 2 steps. This counts as passing. You get no other turns this generation.');
  });

  it('has something to say about every card, and says nothing twice', () => {
    const types: ReadonlyArray<CardType> = [CardType.STANDARD_PROJECT, CardType.STANDARD_ACTION];
    const silent = getCards((card) => !types.includes(card.type)).filter(({name}) => {
      const {actionsAndEffects, description} = new CardSummary({name});
      return actionsAndEffects.length === 0 && description === undefined;
    });
    // This one only gives points.
    expect(silent.map((card) => card.name)).deep.eq([CardName.TRANS_NEPTUNE_PROBE]);

    const repeated = getCards(() => true).filter(({name}) => {
      const {actionsAndEffects} = new CardSummary({name});
      return new Set(actionsAndEffects).size < actionsAndEffects.length;
    });
    expect(repeated.map((card) => card.name)).deep.eq([]);
  });

  for (const run of [
    {name: 'a description', card: CardName.ALGAE, expected: 1},
    {name: 'an action in the box of a corporation', card: CardName.UTOPIA_INVEST, expected: 2},
    {name: 'what the points depend on', card: CardName.IO_MINING_INDUSTRIES, expected: 2},
    {name: 'an action between the symbols, and no description', card: CardName.SECURITY_FLEET, expected: 2},
  ]) {
    it('has all texts: ' + run.name, () => {
      const {texts} = new CardSummary({name: run.card});
      expect(texts, texts.join(' | ')).has.length(run.expected);
    });
  }

  it('has the symbols without the sentences', () => {
    const {symbols, texts} = new CardSummary({name: CardName.IO_MINING_INDUSTRIES});

    expect(texts).includes('1 VP per Jovian tag you have.');
    expect(JSON.stringify(symbols)).contains('titanium').and.not.contains('Jovian tag');
  });

  // Otherwise a player could not see all that a card does.
  it('loses no long text of any card', () => {
    for (const {name, metadata} of getCards(() => true)) {
      const {symbols, texts} = new CardSummary({name});
      const drawn = JSON.stringify(symbols ?? {});
      for (const [, text] of JSON.stringify(metadata.renderData ?? {}).matchAll(/"text":"((?:[^"\\]|\\.)*)"/g)) {
        const plain = JSON.parse(`"${text}"`);
        expect(drawn.includes(text) || texts.some((shown) => shown.includes(plain)), `${name}: ${plain}`).is.true;
      }
    }
  });
});
