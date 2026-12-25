import {Warning} from '@/common/cards/Warning';
import {InputResponse, OrOptionsResponse} from '@/common/inputs/InputResponse';
import {Message} from '@/common/logs/Message';
import {
  AndOptionsModel,
  OrOptionsModel,
  PlayerInputModel,
  SelectCardModel,
  SelectOptionModel,
  SelectPartyModel,
  SelectProjectCardToPlayModel,
  SelectSpaceModel,
} from '@/common/models/PlayerInputModel';

/** The input model the server sends for each kind of action. */
type ActionInputs = {
  claimMilestone: OrOptionsModel;
  fundAward: OrOptionsModel;
  convertPlants: SelectSpaceModel;
  convertHeat: SelectOptionModel;
  partyAction: SelectOptionModel;
  cardAction: SelectCardModel;
  playCard: SelectProjectCardToPlayModel;
  standardProject: SelectProjectCardToPlayModel;
  sellPatents: SelectCardModel;
  trade: AndOptionsModel;
  sendDelegate: SelectPartyModel;
  endTurn: SelectOptionModel;
  undo: SelectOptionModel;
  pass: SelectOptionModel;
  /** Anything without a dedicated control. */
  other: PlayerInputModel;
};

export type ActionKind = keyof ActionInputs;

type ClassifiedInput = {[K in ActionKind]: {kind: K, input: ActionInputs[K]}}[ActionKind];

/** One action offered by the top-level action menu. */
export type ActionEntry = ClassifiedInput & {
  /** Position in the server's list of options. */
  index: number;
  warnings: ReadonlyArray<Warning>;
  /** Price in M€ stated in the title. `undefined` when the title has none. */
  cost: number | undefined;
  /** Wraps the response to `input` as a response to the whole menu. */
  respond: (response: InputResponse) => OrOptionsResponse;
};

const MENU_TITLES: ReadonlyArray<string> = ['Take your first action', 'Take your next action'];
const FUND_AWARD = 'Fund an award (${0} M€)';
const POLICY_ACTION = '${0} (Turmoil ${1})';
const SEND_DELEGATE = 'Send a delegate in an area (';

/**
 * The top-level action menu of the player whose turn it is.
 *
 * Titles are matched against the English text the server sends, whatever language is displayed.
 * An option that is not recognized is kept as `other`, so nothing the server offers is lost.
 */
export class ActionMenu {
  public readonly entries: ReadonlyArray<ActionEntry>;

  private constructor(menu: OrOptionsModel) {
    const kinds = new Set<ActionKind>();
    this.entries = menu.options.map((input, index) => {
      const classified = classify(input);
      // `get` can only reach the first entry of a kind.
      const unique: ClassifiedInput = kinds.has(classified.kind) ? {kind: 'other', input} : classified;
      kinds.add(unique.kind);
      return {
        ...unique,
        index,
        warnings: input.type === 'option' ? input.warnings ?? [] : [],
        cost: cost(unique),
        respond: (response) => ({type: 'or', index, response}),
      };
    });
  }

  /** Reads the menu from `waitingFor`. `undefined` when the player is asked for anything else. */
  public static from(waitingFor: PlayerInputModel | undefined): ActionMenu | undefined {
    if (waitingFor?.type !== 'or' || !MENU_TITLES.includes(englishTitle(waitingFor.title))) {
      return undefined;
    }
    return new ActionMenu(waitingFor);
  }

  /** The entry for `kind`. `undefined` when the server does not offer that action now. */
  public get<K extends Exclude<ActionKind, 'other'>>(kind: K): Extract<ActionEntry, {kind: K}> | undefined {
    return this.entries.find((entry): entry is Extract<ActionEntry, {kind: K}> => entry.kind === kind);
  }

  /** Entries without a dedicated control. */
  public get others(): ReadonlyArray<ActionEntry> {
    return this.entries.filter((entry) => entry.kind === 'other');
  }
}

function englishTitle(title: string | Message): string {
  return typeof title === 'string' ? title : title.message;
}

function classify(input: PlayerInputModel): ClassifiedInput {
  const title = englishTitle(input.title);
  switch (input.type) {
  case 'or':
    switch (title) {
    case 'Claim a milestone': return {kind: 'claimMilestone', input};
    case FUND_AWARD: return {kind: 'fundAward', input};
    }
    break;
  case 'space':
    if (title === 'Convert ${0} plants into greenery') {
      return {kind: 'convertPlants', input};
    }
    break;
  case 'option':
    switch (title) {
    case 'Convert 8 heat into temperature': return {kind: 'convertHeat', input};
    case POLICY_ACTION:
      // A Kelvinists policy replaces the heat conversion. Only the button tells it from other policies.
      switch (input.buttonLabel) {
      case 'Convert heat': return {kind: 'convertHeat', input};
      case 'Pay': return {kind: 'partyAction', input};
      }
      break;
    case 'End Turn': return {kind: 'endTurn', input};
    case 'Undo last action': return {kind: 'undo', input};
    case 'Pass for this generation': return {kind: 'pass', input};
    }
    break;
  case 'card':
    // 'Use CEO once per game action' has no dedicated control, so it stays `other`.
    switch (title) {
    case 'Perform an action from a played card': return {kind: 'cardAction', input};
    case 'Sell patents': return {kind: 'sellPatents', input};
    }
    break;
  case 'projectCard':
    switch (title) {
    case 'Play project card': return {kind: 'playCard', input};
    case 'Standard projects': return {kind: 'standardProject', input};
    }
    break;
  case 'and':
    if (title === 'Trade with a colony tile') {
      return {kind: 'trade', input};
    }
    break;
  case 'party':
    if (title.startsWith(SEND_DELEGATE)) {
      return {kind: 'sendDelegate', input};
    }
    break;
  }
  return {kind: 'other', input};
}

function cost({kind, input}: ClassifiedInput): number | undefined {
  switch (kind) {
  case 'fundAward':
    return typeof input.title === 'string' ? undefined : toNumber(input.title.data[0]?.value);
  case 'sendDelegate': {
    const title = englishTitle(input.title);
    if (title === SEND_DELEGATE + 'from lobby)') {
      return 0;
    }
    return toNumber(title.match(/\((\d+) M€\)$/)?.[1]);
  }
  default:
    return undefined;
  }
}

function toNumber(value: unknown): number | undefined {
  const number = parseInt(String(value));
  return isNaN(number) ? undefined : number;
}
