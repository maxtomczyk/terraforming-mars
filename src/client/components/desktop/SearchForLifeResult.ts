import {CardName} from '@/common/cards/CardName';
import {Color} from '@/common/Color';
import {LogMessage} from '@/common/logs/LogMessage';

/** The messages of the server, in English. */
const USED_ACTION = /^\$\{0\} used \$\{1\} action/;
const REVEALED = '${0} revealed and discarded ${1}';
const FOUND = '${0} found life!';

/** The outcome of one use of the action of Search For Life. */
export type SearchForLifeResult = {
  /** The position of the reveal in the log. */
  index: number;
  /** The card from the top of the deck. */
  revealed: CardName;
  found: boolean;
};

/**
 * Reads the last search of the player with `color` from `messages`, the log of a generation.
 *
 * The server says what came of the action only there.
 */
export function lastSearchForLife(messages: ReadonlyArray<LogMessage>, color: Color): SearchForLifeResult | undefined {
  let result: SearchForLifeResult | undefined;
  /** The card whose action this player used last. Other cards reveal cards too. */
  let action: unknown;
  for (const [index, {message, data}] of messages.entries()) {
    if (data[0]?.value !== color) {
      continue;
    }
    if (USED_ACTION.test(message)) {
      action = data[1]?.value;
    } else if (message === REVEALED && action === CardName.SEARCH_FOR_LIFE) {
      result = {index, revealed: data[1].value as CardName, found: false};
      action = undefined;
    } else if (message === FOUND && result !== undefined) {
      result.found = true;
    }
  }
  return result;
}
