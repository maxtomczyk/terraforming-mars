import {shallowRef} from 'vue';
import {CardOrderStorage} from '@/client/utils/CardOrderStorage';
import {CardName} from '@/common/cards/CardName';
import {CardModel} from '@/common/models/CardModel';
import {PlayerId} from '@/common/Types';

/**
 * The order in which a player keeps the cards in hand.
 *
 * Everything that shows the hand shares one instance, so a change shows everywhere. The browser remembers the order,
 * and the old view uses the same one.
 */
export class HandOrder {
  private readonly positions = shallowRef<{[cardName: string]: number}>({});

  public constructor(private readonly playerId: PlayerId) {
    this.positions.value = CardOrderStorage.getCardOrder(playerId);
  }

  /** Returns `cards` in this order. Cards without a place in it, such as new ones, are last. */
  public apply(cards: ReadonlyArray<CardModel>): ReadonlyArray<CardModel> {
    return CardOrderStorage.getOrdered(this.positions.value, cards);
  }

  /** Replaces the order. An empty one leaves the cards as the server sends them. */
  public set(names: ReadonlyArray<CardName>): void {
    this.positions.value = Object.fromEntries(names.map((name, index) => [name, index + 1]));
    CardOrderStorage.updateCardOrder(this.playerId, this.positions.value);
  }
}
