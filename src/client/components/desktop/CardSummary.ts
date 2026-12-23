import {getCard} from '@/client/cards/ClientCardManifest';
import {$t, translateTextWithParams} from '@/client/directives/i18n';
import {getPreferences} from '@/client/utils/PreferencesManager';
import {CardType} from '@/common/cards/CardType';
import {ClientCard} from '@/common/cards/ClientCard';
import {isDescription} from '@/common/cards/render/CardRenderDescription';
import {ICardRenderRoot, isICardRenderItem, ItemType} from '@/common/cards/render/Types';
import {Tag} from '@/common/cards/Tag';
import {CardModel} from '@/common/models/CardModel';

const ACTION = /^\(?Action: ./i;
const ACTION_OR_EFFECT = /^\(?(Action|Effect): ./i;
/** Three words or more. Anything shorter is a label for the symbols. */
const SENTENCE = /\S\s+\S+\s+\S/;

/** A card in a few words, for places without room for all of it. All text is translated. */
export class CardSummary {
  private readonly clientCard: ClientCard | undefined;

  public constructor(private readonly card: CardModel) {
    this.clientCard = getCard(card.name);
  }

  /** Some names have a suffix that sets them apart from another card. This one doesn't. */
  public get name(): string {
    return $t(this.card.name.split(':')[0]);
  }

  /** The tags as they count for the player, and the one that marks events. */
  public get tags(): ReadonlyArray<Tag> {
    const tags = (this.clientCard?.tags ?? []).map((tag) => tag === Tag.CLONE ? this.card.cloneTag ?? tag : tag);
    return this.clientCard?.type === CardType.EVENT ? [...tags, Tag.EVENT] : tags;
  }

  /** The image of the first tag. */
  public get icon(): string {
    return `assets/tags/${this.tags[0] ?? 'empty'}.png`;
  }

  /** What the card is, for cards without a cost. */
  public get kind(): string | undefined {
    switch (this.clientCard?.type) {
    case CardType.CORPORATION: return $t('Corporation');
    case CardType.PRELUDE: return $t('Prelude');
    case CardType.CEO: return $t('CEO');
    default: return undefined;
    }
  }

  /** The cost with discounts, or the printed one if the player hides discounts, as in `CardCost`. */
  public get cost(): number | undefined {
    if (this.kind !== undefined) {
      return undefined;
    }
    const printed = this.clientCard?.cost;
    return getPreferences().hide_discount_on_cards ? printed : this.card.calculatedCost ?? printed;
  }

  /** The printed cost. `undefined` when it is the same as `cost`. */
  public get baseCost(): number | undefined {
    const printed = this.clientCard?.cost;
    return this.cost === undefined || this.cost === printed ? undefined : printed;
  }

  /** The cost with its unit, or `kind` for cards without a cost. */
  public get price(): string {
    return this.kind ?? `${this.cost ?? 0} M€`;
  }

  /** The points the card gives. `undefined` when it gives none, and when they depend on something. */
  public get points(): string | undefined {
    const points = this.clientCard?.metadata.victoryPoints;
    return typeof points === 'number' ? `${String(points).replace('-', '−')} ${$t('VP')}` : undefined;
  }

  /** What happens when the card is played, and often what it requires. `undefined` for cards that don't say. */
  public get description(): string | undefined {
    const {description, renderData} = this.clientCard?.metadata ?? {};
    if (description !== undefined) {
      return $t(isDescription(description) ? description.text : description);
    }
    // Some cards have all of it between the symbols.
    const sentences = textsIn(renderData, SENTENCE).filter((text) => !ACTION_OR_EFFECT.test(text));
    return sentences.length === 0 ? undefined : sentences.map((text) => $t(text)).join(' ');
  }

  /** The descriptions of the actions drawn on the card. */
  public get actions(): ReadonlyArray<string> {
    return textsIn(this.clientCard?.metadata.renderData, ACTION).map((text) => $t(text));
  }

  /** The descriptions of the actions and the ongoing effects drawn on the card. */
  public get actionsAndEffects(): ReadonlyArray<string> {
    return textsIn(this.clientCard?.metadata.renderData, ACTION_OR_EFFECT).map((text) => $t(text));
  }

  /** How many resources are on the card. `undefined` for a card that can't have any. */
  public get resources(): string | undefined {
    if (this.clientCard?.resourceType === undefined && this.card.isSelfReplicatingRobotsCard !== true) {
      return undefined;
    }
    return translateTextWithParams('On this card: ${0}', [String(this.card.resources ?? 0)]);
  }
}

/** The texts in `item` that match `pattern`, in English. */
function textsIn(item: ItemType, pattern: RegExp): Array<string> {
  // Most cards have a description below the symbols. Others have the text between them, some in parentheses.
  const text = item !== undefined && isICardRenderItem(item) ? item.text : item;
  if (typeof text === 'string') {
    return pattern.test(text) ? [text] : [];
  }
  const {rows = []} = (item ?? {}) as Partial<ICardRenderRoot>;
  return rows.flat().flatMap((child) => textsIn(child, pattern));
}
