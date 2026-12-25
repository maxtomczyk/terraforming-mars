import {SelectCardModel} from '@/common/models/PlayerInputModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {Phase} from '@/common/Phase';

const TITLES: ReadonlyArray<string> = [
  'Select card(s) to buy',
  'Select up to ${0} card(s) to buy',
  'You cannot afford any cards',
];

/**
 * The prompt to buy cards at the start of a generation.
 *
 * Titles are matched against the English text the server sends, whatever language is displayed.
 */
export class BuyPrompt {
  /**
   * Reads the prompt from `playerView`. `undefined` when the player is asked for anything else.
   *
   * With Underworld, buying can be one of two options. That is another prompt, because this one can't show the other option.
   */
  public static from({game, waitingFor}: PlayerViewModel): SelectCardModel | undefined {
    if (game.phase !== Phase.RESEARCH || waitingFor?.type !== 'card') {
      return undefined;
    }
    const title = typeof waitingFor.title === 'string' ? waitingFor.title : waitingFor.title.message;
    return TITLES.includes(title) ? waitingFor : undefined;
  }
}
