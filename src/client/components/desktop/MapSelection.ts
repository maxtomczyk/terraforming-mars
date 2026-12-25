import {InjectionKey, ref, shallowRef} from 'vue';
import {Message} from '@/common/logs/Message';
import {SpaceId} from '@/common/Types';

type Offer = {
  spaces: ReadonlySet<SpaceId>;
  onSelect: (spaceId: SpaceId) => void;
  title?: string | Message;
};

/**
 * The choice of a space on the desktop map.
 *
 * Connects a prompt, which knows the legal spaces, with the map, which shows them. At most one prompt has the map at
 * a time.
 */
export class MapSelection {
  /** Where the desktop screen provides its instance. The old screens provide none. */
  public static readonly KEY: InjectionKey<MapSelection> = Symbol('MapSelection');

  private readonly currentOffer = shallowRef<Offer>();
  private readonly currentSelection = ref<SpaceId>();

  /** Spaces the player may choose now. `undefined` when there is nothing to choose. */
  public get spaces(): ReadonlySet<SpaceId> | undefined {
    return this.currentOffer.value?.spaces;
  }

  /** What the space is for. `undefined` when there is nothing to choose, or when the prompt doesn't say. */
  public get title(): string | Message | undefined {
    return this.currentOffer.value?.title;
  }

  /** The space marked as chosen, which the player may still have to confirm. */
  public get selected(): SpaceId | undefined {
    return this.currentSelection.value;
  }

  public set selected(spaceId: SpaceId | undefined) {
    this.currentSelection.value = spaceId;
  }

  /**
   * Lets the player choose one of `spaces`, in place of any earlier offer.
   *
   * `onSelect` is called for every choice, until the returned function withdraws the offer.
   */
  public offer(spaces: Iterable<SpaceId>, onSelect: (spaceId: SpaceId) => void, title?: string | Message): () => void {
    const offer: Offer = {spaces: new Set(spaces), onSelect, title};
    this.currentOffer.value = offer;
    this.selected = undefined;
    return () => {
      // A later offer is not this one's to withdraw.
      if (this.currentOffer.value === offer) {
        this.currentOffer.value = undefined;
        this.selected = undefined;
      }
    };
  }

  /** Chooses `spaceId`. Does nothing if that space is not on offer. */
  public select(spaceId: SpaceId): void {
    const offer = this.currentOffer.value;
    if (offer?.spaces.has(spaceId)) {
      this.selected = spaceId;
      offer.onSelect(spaceId);
    }
  }
}
