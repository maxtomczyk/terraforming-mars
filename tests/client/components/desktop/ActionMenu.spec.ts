import {expect} from 'chai';
import {ActionKind, ActionMenu} from '@/client/components/desktop/ActionMenu';
import {$t, setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {CardName} from '@/common/cards/CardName';
import {ColonyName} from '@/common/colonies/ColonyName';
import {InputResponse} from '@/common/inputs/InputResponse';
import {Payment} from '@/common/inputs/Payment';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {Message} from '@/common/logs/Message';
import {OrOptionsModel, PlayerInputModel} from '@/common/models/PlayerInputModel';
import {PartyName} from '@/common/turmoil/PartyName';
import ownTurn from './fixtures/own-turn.json';
import placement from './fixtures/placement.json';
import buying from './fixtures/buying.json';
import plUi from '@/locales/pl/ui.json';
import plTurmoil from '@/locales/pl/turmoil.json';

type Row = {
  type: PlayerInputModel['type'];
  title: string | Message;
  buttonLabel?: string;
  response: InputResponse;
  expected: {kind: ActionKind, cost?: number};
};

function msg(message: string, ...values: Array<string>): Message {
  return {message, data: values.map((value) => ({type: LogMessageDataType.RAW_STRING, value}))};
}

const OPTION: InputResponse = {type: 'option'};
const FIRST_OPTION: InputResponse = {type: 'or', index: 0, response: OPTION};
const DELEGATE: InputResponse = {type: 'party', partyName: PartyName.GREENS};

// Every row of the action map, in the order the server builds the menu.
const ROWS: ReadonlyArray<Row> = [
  {type: 'or', title: 'Claim a milestone', response: FIRST_OPTION, expected: {kind: 'claimMilestone'}},
  {type: 'space', title: msg('Convert ${0} plants into greenery', '8'), response: {type: 'space', spaceId: '35'}, expected: {kind: 'convertPlants'}},
  {type: 'option', title: 'Convert 8 heat into temperature', buttonLabel: 'Convert heat', response: OPTION, expected: {kind: 'convertHeat'}},
  {type: 'option', title: msg('${0} (Turmoil ${1})', 'Convert 6 heat into temperature', PartyName.KELVINISTS), buttonLabel: 'Convert heat', response: OPTION, expected: {kind: 'convertHeat'}},
  {type: 'option', title: msg('${0} (Turmoil ${1})', 'Spend 10 M€ to draw 3 cards', PartyName.SCIENTISTS), buttonLabel: 'Pay', response: OPTION, expected: {kind: 'partyAction'}},
  {type: 'card', title: 'Perform an action from a played card', response: {type: 'card', cards: [CardName.SEARCH_FOR_LIFE]}, expected: {kind: 'cardAction'}},
  {type: 'card', title: 'Use CEO once per game action', response: {type: 'card', cards: [CardName.KAREN]}, expected: {kind: 'other'}},
  {type: 'projectCard', title: 'Play project card', response: {type: 'projectCard', card: CardName.ALGAE, payment: Payment.of({megacredits: 10})}, expected: {kind: 'playCard'}},
  {type: 'and', title: 'Trade with a colony tile', response: {type: 'and', responses: [FIRST_OPTION, {type: 'colony', colonyName: ColonyName.LUNA}]}, expected: {kind: 'trade'}},
  {type: 'party', title: 'Send a delegate in an area (from lobby)', response: DELEGATE, expected: {kind: 'sendDelegate', cost: 0}},
  {type: 'party', title: 'Send a delegate in an area (3 M€)', response: DELEGATE, expected: {kind: 'sendDelegate', cost: 3}},
  {type: 'party', title: 'Send a delegate in an area (5 M€)', response: DELEGATE, expected: {kind: 'sendDelegate', cost: 5}},
  {type: 'option', title: 'End Turn', response: OPTION, expected: {kind: 'endTurn'}},
  {type: 'or', title: msg('Fund an award (${0} M€)', '14'), response: FIRST_OPTION, expected: {kind: 'fundAward', cost: 14}},
  {type: 'projectCard', title: 'Standard projects', response: {type: 'projectCard', card: CardName.ASTEROID_STANDARD_PROJECT, payment: Payment.of({megacredits: 14})}, expected: {kind: 'standardProject'}},
  {type: 'option', title: 'Pass for this generation', response: OPTION, expected: {kind: 'pass'}},
  {type: 'card', title: 'Sell patents', response: {type: 'card', cards: [CardName.ALGAE]}, expected: {kind: 'sellPatents'}},
  {type: 'option', title: 'Undo last action', response: OPTION, expected: {kind: 'undo'}},
];

const UNKNOWN: Pick<Row, 'type' | 'title'> = {type: 'option', title: 'Do something new'};

/** Only the attributes the menu reads. */
function toInput(row: Pick<Row, 'type' | 'title' | 'buttonLabel'>): PlayerInputModel {
  return {type: row.type, title: row.title, buttonLabel: row.buttonLabel ?? 'Confirm'} as PlayerInputModel;
}

function toMenu(options: Array<PlayerInputModel>, title = 'Take your next action'): OrOptionsModel {
  return {type: 'or', title, buttonLabel: 'Take action', options};
}

function read(waitingFor: PlayerInputModel): ActionMenu {
  const menu = ActionMenu.from(waitingFor);
  if (menu === undefined) {
    throw new Error('Expected an action menu');
  }
  return menu;
}

describe('ActionMenu', () => {
  function reset() {
    localStorage.removeItem('lang');
    PreferencesManager.resetForTest();
    setTranslationsForTest(undefined);
  }

  beforeEach(reset);
  afterEach(reset);

  for (const row of ROWS) {
    it(`recognizes ${JSON.stringify(row.title)}`, () => {
      const input = toInput(row);
      const entry = read(toMenu([toInput(UNKNOWN), input])).entries[1];

      expect(entry.kind).eq(row.expected.kind);
      expect(entry.cost).eq(row.expected.cost);
      expect(entry.index).eq(1);
      expect(entry.input).eq(input);
      expect(entry.respond(row.response)).deep.eq({type: 'or', index: 1, response: row.response});
    });
  }

  for (const title of ['Take your first action', 'Take your next action']) {
    it(`reads the menu titled ${title}`, () => {
      expect(read(toMenu([toInput(UNKNOWN)], title)).entries).has.length(1);
    });
  }

  for (const run of [
    {name: 'nothing', waitingFor: undefined},
    {name: 'an `or` with another title', waitingFor: toMenu([toInput(ROWS[0])], 'Select how to pay')},
    {name: 'another type with the menu title', waitingFor: toInput({type: 'option', title: 'Take your next action'})},
    {name: 'placing a tile', waitingFor: placement.waitingFor as PlayerInputModel},
    {name: 'buying cards', waitingFor: buying.waitingFor as PlayerInputModel},
  ]) {
    it(`is not a menu: ${run.name}`, () => {
      expect(ActionMenu.from(run.waitingFor)).is.undefined;
    });
  }

  for (const run of [
    {name: 'unknown title', option: UNKNOWN},
    {name: 'known title with another type', option: {type: 'card', title: 'End Turn'}},
    {name: 'policy action with an unknown button', option: {type: 'option', title: msg('${0} (Turmoil ${1})', 'x', 'y'), buttonLabel: 'New'}},
    {name: 'unknown type', option: {type: 'deltaProject', title: 'Play project card'}},
  ] as const) {
    it(`keeps an unrecognized option: ${run.name}`, () => {
      const menu = read(toMenu([toInput({type: 'option', title: 'End Turn'}), toInput(run.option)]));

      expect(menu.others.map((entry) => entry.index)).deep.eq([1]);
      expect(menu.others[0].respond(OPTION)).deep.eq({type: 'or', index: 1, response: OPTION});
    });
  }

  it('follows the server indices when the order changes', () => {
    const menu = read(toMenu([...ROWS].reverse().map(toInput)));

    expect(menu.get('undo')?.index).eq(0);
    expect(menu.get('claimMilestone')?.index).eq(ROWS.length - 1);
  });

  it('offers nothing the server did not send', () => {
    const menu = read(toMenu([toInput({type: 'option', title: 'Pass for this generation'})]));

    expect(menu.get('pass')?.index).eq(0);
    expect(menu.get('endTurn')).is.undefined;
    expect(menu.others).is.empty;
  });

  it('keeps a second option of the same kind reachable', () => {
    const endTurn = toInput({type: 'option', title: 'End Turn'});
    const menu = read(toMenu([endTurn, endTurn]));

    expect(menu.get('endTurn')?.index).eq(0);
    expect(menu.others.map((entry) => entry.index)).deep.eq([1]);
  });

  it('exposes the warnings of an option', () => {
    const menu = read(toMenu([
      {type: 'option', title: 'Convert 8 heat into temperature', buttonLabel: 'Convert heat', warnings: ['maxtemp']},
      {type: 'option', title: 'End Turn', buttonLabel: 'End'},
    ]));

    expect(menu.get('convertHeat')?.warnings).deep.eq(['maxtemp']);
    expect(menu.get('endTurn')?.warnings).is.empty;
  });

  it('has no cost when the title states none', () => {
    const menu = read(toMenu([
      toInput({type: 'or', title: msg('Fund an award (${0} M€)')}),
      toInput({type: 'party', title: 'Send a delegate in an area (for free)'}),
    ]));

    expect(menu.get('fundAward')).has.property('cost', undefined);
    expect(menu.get('sendDelegate')).has.property('cost', undefined);
  });

  it('recognizes the same options after they were displayed in Polish', () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest({...plUi, ...plTurmoil});
    const waitingFor = toMenu(ROWS.map(toInput));

    expect($t(waitingFor.title)).eq('Faza akcji, wykonaj jedną z dostępnych akcji');
    const titles = waitingFor.options.map((option) => $t(option.title));

    expect(titles).includes('Ufunduj nagrodę (14 M€)');
    expect(titles).includes('Zakończ turę');
    expect(read(waitingFor).entries.map((entry) => entry.kind)).deep.eq([
      'claimMilestone',
      'convertPlants',
      'convertHeat',
      'other', // The menu never holds two heat conversions.
      'partyAction',
      'cardAction',
      'other',
      'playCard',
      'trade',
      'sendDelegate',
      'other', // Nor two ways to send a delegate.
      'other',
      'endTurn',
      'fundAward',
      'standardProject',
      'pass',
      'sellPatents',
      'undo',
    ]);
  });

  it('reads a menu captured from a real game', () => {
    const menu = read(ownTurn.waitingFor as PlayerInputModel);

    expect(menu.entries.map(({kind, cost}) => ({kind, cost}))).deep.eq([
      {kind: 'playCard', cost: undefined},
      {kind: 'trade', cost: undefined},
      {kind: 'sendDelegate', cost: 5},
      {kind: 'endTurn', cost: undefined},
      {kind: 'fundAward', cost: 8},
      {kind: 'standardProject', cost: undefined},
      {kind: 'pass', cost: undefined},
      {kind: 'sellPatents', cost: undefined},
      {kind: 'undo', cost: undefined},
    ]);
    expect(menu.get('undo')?.warnings).deep.eq(['undoBestEffort']);
  });
});
