import {shallowRef} from 'vue';
import {CardOrderStorage} from '@/client/utils/CardOrderStorage';
import {LocalStorageStore} from '@/client/utils/LocalStorageStore';
import {SortKey} from '@/client/utils/SortOrder';
import {CardName} from '@/common/cards/CardName';
import {CardModel} from '@/common/models/CardModel';
import {PlayerId} from '@/common/Types';

/** The sort each player picked. Forgotten after 90 days, like the order of the cards. */
const sorts = new LocalStorageStore<SortKey>({prefix: 'handSort', ttlMs: 90 * 24 * 60 * 60 * 1000});

/**
 * The order in which a player keeps the cards in hand.
 *
 * Everything that shows the hand shares one instance, so a change shows everywhere. The browser remembers the order,
 * and the old view uses the same one.
 */
export class HandOrder {
  private readonly positions = shallowRef<{[cardName: string]: number}>({});
  private readonly key = shallowRef<SortKey>();

  public constructor(private readonly playerId: PlayerId) {
    this.positions.value = CardOrderStorage.getCardOrder(playerId);
    this.key.value = sorts.get(playerId);
  }

  /** The sort the player wants the cards kept in. `undefined` when they keep them by hand. */
  public get sortKey(): SortKey | undefined {
    return this.key.value;
  }

  /** Returns `cards` in this order. Cards without a place in it, such as new ones, are last. */
  public apply(cards: ReadonlyArray<CardModel>): ReadonlyArray<CardModel> {
    return CardOrderStorage.getOrdered(this.positions.value, cards);
  }

  /** Replaces the order by hand, which ends any sort. An empty one leaves the cards as the server sends them. */
  public set(names: ReadonlyArray<CardName>): void {
    this.key.value = undefined;
    sorts.remove(this.playerId);
    this.setPositions(names);
  }

  /** Remembers the sort by `key`, and that `names` is the order it gives now. */
  public keepSorted(key: SortKey, names: ReadonlyArray<CardName>): void {
    this.key.value = key;
    sorts.set(this.playerId, key);
    this.setPositions(names);
  }

  private setPositions(names: ReadonlyArray<CardName>): void {
    this.positions.value = Object.fromEntries(names.map((name, index) => [name, index + 1]));
    CardOrderStorage.updateCardOrder(this.playerId, this.positions.value);
  }
}
