// Plays a 4-player game on the real engine and saves player views as fixtures for the desktop screen specs.
//
// Usage: npx tsx tests/testing/captureDesktopFixtures.ts

import './setup';
import {mkdirSync, writeFileSync} from 'fs';
import {join} from 'path';
import {CardName} from '@/common/cards/CardName';
import {InputResponse} from '@/common/inputs/InputResponse';
import {Payment} from '@/common/inputs/Payment';
import {SELECT_PROJECTS_TITLE} from '@/common/inputs/SelectInitialCards';
import {OrOptionsModel, PlayerInputModel, SelectCardModel, SelectProjectCardToPlayModel} from '@/common/models/PlayerInputModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {Phase} from '@/common/Phase';
import {Server} from '@/server/models/ServerModel';
import {testGame} from '../TestGame';
import {TestPlayer} from '../TestPlayer';

const OUTPUT_DIR = join('tests', 'client', 'components', 'desktop', 'fixtures');
const MAX_STEPS = 5000;
/** The first generation to capture, so that the views hold tiles, played cards and production. */
const FIRST_GENERATION = 3;

/** Values that differ on every run, and what the fixtures hold instead. */
const FIXED_VALUES: Record<string, unknown> = {
  requestId: 'request-id',
  expectedPurgeTimeMs: 0,
  sumElapsed: 0,
  startedAt: 0,
};

const STANDARD_PROJECTS: ReadonlyArray<CardName> = [
  CardName.CITY_STANDARD_PROJECT,
  CardName.AQUIFER_STANDARD_PROJECT,
  CardName.ASTEROID_STANDARD_PROJECT,
];

type Capture = {
  file: string;
  /** Returns true when `player`, being asked `input`, is in the state to save. */
  matches: (player: TestPlayer, input: PlayerInputModel | undefined) => boolean;
};

const CAPTURES: ReadonlyArray<Capture> = [
  {
    file: 'own-turn.json',
    matches: (player, input) => player.game.phase === Phase.ACTION &&
      input?.type === 'or' &&
      titleOf(input) === 'Take your next action' &&
      input.options.some((option) => titleOf(option) === 'Play project card'),
  },
  {
    file: 'rivals-turn.json',
    matches: (player, input) => player.game.phase === Phase.ACTION &&
      input === undefined &&
      player.game.activePlayer.id !== player.id,
  },
  {
    file: 'placement.json',
    matches: (player, input) => player.game.phase === Phase.ACTION &&
      input?.type === 'space' &&
      titleOf(input) === 'Select space for city tile',
  },
  {
    file: 'buying.json',
    matches: (player, input) => player.game.phase === Phase.RESEARCH && input?.type === 'card' && input.max > 0,
  },
];

function titleOf(input: PlayerInputModel): string {
  return typeof input.title === 'string' ? input.title : input.title.message;
}

function pay(player: TestPlayer, amount: number): Payment {
  const megacredits = Math.min(player.megaCredits, amount);
  return Payment.of({megacredits, heat: amount - megacredits});
}

function selectCards(input: SelectCardModel, count: number): InputResponse {
  const cards = input.cards.filter((card) => card.isDisabled !== true).map((card) => card.name);
  return {type: 'card', cards: cards.slice(0, Math.max(input.min, Math.min(input.max, count)))};
}

/** Plays the first card `player` can pay for in M€ alone, or `undefined` when there is none. */
function playCard(player: TestPlayer, input: SelectProjectCardToPlayModel, allowed?: ReadonlyArray<CardName>): InputResponse | undefined {
  const card = input.cards.find((candidate) =>
    candidate.isDisabled !== true &&
    (candidate.calculatedCost ?? 0) <= player.megaCredits &&
    (allowed === undefined || allowed.includes(candidate.name)));
  if (card === undefined) {
    return undefined;
  }
  return {type: 'projectCard', card: card.name, payment: pay(player, card.calculatedCost ?? 0)};
}

/** Answers `player`'s action menu, or `undefined` when `input` is some other choice. */
function takeAction(player: TestPlayer, input: OrOptionsModel): InputResponse | undefined {
  if (!titleOf(input).startsWith('Take your ')) {
    return undefined;
  }
  for (const title of [
    'Claim a milestone',
    'Convert ${0} plants into greenery',
    'Convert 8 heat into temperature',
    'Send a delegate in an area (from lobby)',
    'Play project card',
    'Trade with a colony tile',
    'Perform an action from a played card',
    'Standard projects',
    'Pass for this generation',
  ]) {
    const index = input.options.findIndex((option) => titleOf(option) === title);
    if (index === -1) {
      continue;
    }
    const option = input.options[index];
    const response = option.type === 'projectCard' ?
      playCard(player, option, title === 'Standard projects' ? STANDARD_PROJECTS : undefined) :
      respond(player, option);
    if (response !== undefined) {
      return {type: 'or', index, response};
    }
  }
  throw new Error('No action to take');
}

/** Gives a simple legal answer to `input`. */
function respond(player: TestPlayer, input: PlayerInputModel): InputResponse {
  switch (input.type) {
  case 'initialCards':
    return {
      type: 'initialCards',
      responses: input.options.map((option) =>
        option.type === 'card' && option.title === SELECT_PROJECTS_TITLE ? selectCards(option, 4) : respond(player, option)),
    };
  case 'or':
    return takeAction(player, input) ?? {type: 'or', index: 0, response: respond(player, input.options[0])};
  case 'and':
    return {type: 'and', responses: input.options.map((option) => respond(player, option))};
  case 'option':
    return {type: 'option'};
  case 'card':
    return selectCards(input, player.game.phase === Phase.RESEARCH ? 3 : 1);
  case 'projectCard': {
    const response = playCard(player, input);
    if (response !== undefined) {
      return response;
    }
    break;
  }
  case 'space':
    return {type: 'space', spaceId: input.spaces[0]};
  case 'colony':
    return {type: 'colony', colonyName: input.coloniesModel[0].name};
  case 'party':
    return {type: 'party', partyName: input.parties[0]};
  case 'delegate':
    return {type: 'delegate', player: input.players[0]};
  case 'player':
    return {type: 'player', player: input.players[0]};
  case 'amount':
    return {type: 'amount', amount: input.max};
  case 'payment':
    return {type: 'payment', payment: pay(player, input.amount)};
  case 'resource':
    return {type: 'resource', resource: input.include[0]};
  }
  throw new Error(`No answer for ${input.type}: ${titleOf(input)}`);
}

/**
 * Writes `model` as it reaches the client, without values that change on every run.
 *
 * Player names and participant ids need no replacing: `testGame` already makes them up.
 */
function save(file: string, model: PlayerViewModel): void {
  const named = {...model, game: {...model.game, name: 'Fixture game'}};
  const json = JSON.stringify(named, (key, value) => value !== undefined && key in FIXED_VALUES ? FIXED_VALUES[key] : value, 2);
  writeFileSync(join(OUTPUT_DIR, file), json + '\n');
  console.log(`${file}: generation ${model.game.generation}, ${model.color}`);
}

function capture(): void {
  mkdirSync(OUTPUT_DIR, {recursive: true});
  const [game, ...players] = testGame(4, {
    expansions: {venus: true, colonies: true, prelude: true, turmoil: true},
    undoOption: true,
    skipInitialCardSelection: false,
  });

  const pending = new Set(CAPTURES);
  for (let step = 0; step < MAX_STEPS; step++) {
    if (game.generation >= FIRST_GENERATION) {
      for (const {player, target} of players.flatMap((player) => Array.from(pending, (target) => ({player, target})))) {
        if (pending.has(target) && target.matches(player, Server.getWaitingFor(player, player.getWaitingFor()))) {
          save(target.file, Server.getPlayerModel(player));
          pending.delete(target);
        }
      }
    }
    if (pending.size === 0) {
      return;
    }

    const player = players.find((candidate) => candidate.getWaitingFor() !== undefined);
    const input = player === undefined ? undefined : Server.getWaitingFor(player, player.getWaitingFor());
    if (player === undefined || input === undefined) {
      break;
    }
    player.process(respond(player, input));
  }
  throw new Error('Not captured: ' + Array.from(pending, (target) => target.file).join(', '));
}

capture();
