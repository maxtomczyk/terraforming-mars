import {getCard} from '@/client/cards/ClientCardManifest';
import {SpecialTags} from '@/client/cards/SpecialTags';
import {CardName} from '@/common/cards/CardName';
import {Tag} from '@/common/cards/Tag';
import {GameModel} from '@/common/models/GameModel';
import {PublicPlayerModel} from '@/common/models/PlayerModel';
import {PartyName} from '@/common/turmoil/PartyName';

export type InterfaceTagsType = Tag | SpecialTags | 'separator';

/** What a player has of one tag, or of something counted next to the tags. */
export type TagDetail = {
  name: InterfaceTagsType;
  discount: number;
  points: number;
  halfPoints: number;
  count: number;
  asterisk: boolean;
  substitution?: Tag;
};

const ORDER: ReadonlyArray<InterfaceTagsType> = [
  Tag.BUILDING,
  Tag.SPACE,
  Tag.SCIENCE,
  Tag.POWER,
  Tag.EARTH,
  Tag.JOVIAN,
  Tag.VENUS,
  Tag.PLANT,
  Tag.MICROBE,
  Tag.ANIMAL,
  Tag.CITY,
  Tag.MOON,
  Tag.MARS,
  Tag.CRIME,
  'separator',
  Tag.EVENT,
  SpecialTags.NONE,
  Tag.WILD,
  SpecialTags.INFLUENCE,
  SpecialTags.CITY_COUNT,
  SpecialTags.COLONY_COUNT,
  SpecialTags.UNDERGROUND_TOKEN_COUNT,
  SpecialTags.CORRUPTION,
  SpecialTags.NEGATIVE_VP,
];

/** Counts the tags of a player, with the discounts and points that depend on them. */
export class TagDetails {
  /** True when `tag` matters in `game`. */
  public static isInGame(tag: InterfaceTagsType, game: GameModel): boolean {
    const gameOptions = game.gameOptions;
    switch (tag) {
    case SpecialTags.COLONY_COUNT:
      return gameOptions.expansions.colonies !== false;
    case SpecialTags.INFLUENCE:
      return game.turmoil !== undefined;
    case SpecialTags.UNDERGROUND_TOKEN_COUNT:
    case SpecialTags.CORRUPTION:
    case SpecialTags.NEGATIVE_VP:
      return gameOptions.expansions.underworld !== false;
    case Tag.VENUS:
    case Tag.MOON:
    case Tag.MARS:
    case Tag.CRIME:
      return game.tags.includes(tag);
    }
    return true;
  }

  /** The discount that applies to every card, regardless of its tags. */
  public static discountForAll(player: PublicPlayerModel): number {
    let discount = player.cardDiscount ?? 0;
    for (const card of player.tableau) {
      for (const d of card.discount ?? []) {
        if (d.tag === undefined) {
          discount += d.amount;
        }
      }
    }
    return discount;
  }

  /** Every tag in the order of display, including those that are not in `game`. */
  public static inOrder(player: PublicPlayerModel, game: GameModel): Array<TagDetail> {
    type DetailsByTag = Record<InterfaceTagsType, TagDetail>;

    // Start by giving every entry a default value
    const interim = ORDER.map((key) => [
      key,
      {name: key, discount: 0, points: 0, count: TagDetails.count(key, player), halfPoints: 0, asterisk: false},
    ]);
    const details: DetailsByTag = Object.fromEntries(interim);

    // For each card
    for (const card of player.tableau) {
      // Calculate discount
      for (const discount of card.discount ?? []) {
        if (discount.tag !== undefined) {
          details[discount.tag].discount += discount.amount;
        }
      }

      // See https://github.com/terraforming-mars/terraforming-mars/issues/5236
      if (card.name === CardName.CULTIVATION_OF_VENUS || card.name === CardName.VENERA_BASE) {
        details[Tag.VENUS].halfPoints++;
      } else {
        const vps = getCard(card.name)?.victoryPoints;
        if (vps !== undefined && typeof(vps) !== 'number' && vps !== 'special') {
          // Special case Commercial District etc.
          const asterisk = vps.nextToThis !== undefined;
          if (vps.tag !== undefined) {
            if (!asterisk) {
              details[vps.tag].points += ((vps.each ?? 1) / (vps.per ?? 1));
            } else {
              details[vps.tag].asterisk = true;
            }
          }
          if (vps.cities !== undefined) {
            if (!asterisk) {
              details['city-count'].points += ((vps.each ?? 1) / (vps.per ?? 1));
            } else {
              details['city-count'].asterisk = true;
            }
          }
        }
      }
    }

    // Other modifiers
    if (game.turmoil?.ruling === PartyName.UNITY && game.turmoil.politicalAgendas?.unity.policyId === 'up04') {
      details[Tag.SPACE].discount += 2;
    }

    // Tag substitutions
    for (const card of player.tableau) {
      if (card.name === CardName.EARTH_EMBASSY) {
        details[Tag.EARTH].substitution = Tag.MOON;
      }
      if (card.name === CardName.HABITAT_MARTE) {
        details[Tag.SCIENCE].substitution = Tag.MARS;
      }
    }

    return ORDER.map((tag) => details[tag]);
  }

  private static count(tagName: InterfaceTagsType, player: PublicPlayerModel): number {
    switch (tagName) {
    case SpecialTags.COLONY_COUNT:
      return player.coloniesCount || 0;
    case SpecialTags.INFLUENCE:
      return player.influence || 0;
    case SpecialTags.CITY_COUNT:
      return player.citiesCount || 0;
    case SpecialTags.NONE:
      return player.noTagsCount || 0;
    case SpecialTags.UNDERGROUND_TOKEN_COUNT:
      return player.underworldData.tokens.length;
    case SpecialTags.CORRUPTION:
      return player.underworldData.corruption;
    case SpecialTags.NEGATIVE_VP:
      return player.victoryPointsBreakdown.negativeVP;
    case 'separator':
      return -1;
    default:
      return player.tags[tagName];
    }
  }
}
