import {ActionMenu} from '@/client/components/desktop/ActionMenu';
import {CardName} from '@/common/cards/CardName';
import {CardModel} from '@/common/models/CardModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';

/** The cards in hand that can be played now, as far as the server says. */
export class PlayableCards {
  private readonly projects: ReadonlySet<CardName>;
  /** `undefined` when the server has not said, as on another player's turn. */
  private readonly playable: ReadonlySet<CardName> | undefined;

  public constructor(playerView: PlayerViewModel) {
    this.projects = new Set(playerView.cardsInHand.map((card) => card.name));
    const menu = ActionMenu.from(playerView.waitingFor);
    if (menu !== undefined) {
      // The menu offers this action only if at least one card can be played.
      const cards = menu.get('playCard')?.input.cards ?? [];
      this.playable = new Set(cards.filter((card) => !card.isDisabled).map((card) => card.name));
    }
  }

  /** True when the server has said which projects can be played. */
  public get isKnown(): boolean {
    return this.playable !== undefined;
  }

  /** Whether `card` can be played. `undefined` for preludes and CEOs, which the action menu is not about. */
  public has(card: CardModel): boolean | undefined {
    return this.projects.has(card.name) ? this.playable?.has(card.name) : undefined;
  }
}
