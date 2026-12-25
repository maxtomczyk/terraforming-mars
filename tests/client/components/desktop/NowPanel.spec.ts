import {existsSync} from 'fs';
import {flushPromises, mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import {GameLogStore} from '@/client/components/desktop/GameLogStore';
import NowPanel from '@/client/components/desktop/NowPanel.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {CardName} from '@/common/cards/CardName';
import {Color} from '@/common/Color';
import {LogMessage} from '@/common/logs/LogMessage';
import {LogMessageData} from '@/common/logs/LogMessageData';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {LogMessageType} from '@/common/logs/LogMessageType';
import {MilestoneName} from '@/common/ma/MilestoneName';
import {PlayerInputModel, SelectCardModel} from '@/common/models/PlayerInputModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {PartyName} from '@/common/turmoil/PartyName';
import agendas from '@/locales/pl/agendas.json';
import baseCards from '@/locales/pl/base_cards.json';
import logMessages from '@/locales/pl/log_messages.json';
import turmoilEvents from '@/locales/pl/turmoil_events.json';
import ui from '@/locales/pl/ui.json';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import ownTurn from './fixtures/own-turn.json';
import rivalsTurn from './fixtures/rivals-turn.json';

const PASS: PlayerInputModel = {type: 'option', title: 'Pass for this generation', buttonLabel: 'Pass'};
const CONVERT_HEAT: PlayerInputModel = {
  type: 'option',
  title: 'Convert 8 heat into temperature',
  buttonLabel: 'Convert heat',
  warnings: ['maxtemp'],
};
const KELVINISTS_HEAT: PlayerInputModel = {
  type: 'option',
  title: {
    message: '${0} (Turmoil ${1})',
    data: [
      {type: LogMessageDataType.STRING, value: 'Convert 6 heat into temperature'},
      {type: LogMessageDataType.PARTY, value: PartyName.KELVINISTS},
    ],
  },
  buttonLabel: 'Convert heat',
};
const CONVERT_PLANTS = {
  type: 'space',
  title: {message: 'Convert ${0} plants into greenery', data: [{type: LogMessageDataType.RAW_STRING, value: '7'}]},
  buttonLabel: 'Save',
  spaces: ['16', '17'],
} as PlayerInputModel;
const CARD_ACTION: SelectCardModel = {
  type: 'card',
  title: 'Perform an action from a played card',
  buttonLabel: 'Take action',
  cards: [{name: CardName.SEARCH_FOR_LIFE}, {name: CardName.ELECTRO_CATAPULT, isDisabled: true}],
  min: 1,
  max: 1,
  selectBlueCardAction: true,
  showOnlyInLearnerMode: false,
  showOwner: false,
  showSelectAll: false,
};

/** The option of the recorded menu with this title. */
function recorded(title: string): PlayerInputModel {
  return structuredClone(ownTurn.waitingFor.options.find((option) => option.title === title)) as unknown as PlayerInputModel;
}

function message(text: string, color: Color, ...data: Array<LogMessageData>): LogMessage {
  return new LogMessage(LogMessageType.DEFAULT, text, [{type: LogMessageDataType.PLAYER, value: color}, ...data]);
}

const PLAYED_ANTS = message('${0} played ${1}', 'blue', {type: LogMessageDataType.CARD, value: CardName.ANTS});

describe('NowPanel', () => {
  useFakeLocalStorage();

  beforeEach(() => PreferencesManager.resetForTest());
  afterEach(() => {
    setTranslationsForTest(undefined);
    global.localStorage.clear();
    PreferencesManager.resetForTest();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  type Overrides = {
    fixture?: unknown,
    options?: ReadonlyArray<PlayerInputModel>,
    /** The milestones whose requirement this player meets. */
    claimable?: ReadonlyArray<MilestoneName>,
    /** The milestones that a rival claimed. */
    claimed?: ReadonlyArray<MilestoneName>,
    /** True for a game with the recorded global events. */
    hasEvent?: boolean,
  };

  /** A recorded game, where this player is yellow. During the own turn, only `options` are in the menu. */
  function view({fixture = ownTurn, options = [PASS], claimable = [], claimed = [], hasEvent = false}: Overrides = {}): PlayerViewModel {
    const playerView = structuredClone(fixture) as PlayerViewModel;
    const {game, thisPlayer, waitingFor} = playerView;
    if (waitingFor?.type === 'or') {
      waitingFor.options = [...options];
    }
    for (const milestone of game.milestones) {
      for (const score of milestone.scores) {
        // A rival who meets a requirement is no reason for a row.
        score.claimable = score.color !== thisPlayer.color || claimable.includes(milestone.name);
      }
      if (claimed.includes(milestone.name)) {
        milestone.playerName = 'player1';
        milestone.color = 'blue';
      }
    }
    if (!hasEvent && game.turmoil !== undefined) {
      game.turmoil.current = undefined;
    }
    return playerView;
  }

  async function createWrapper(playerView: PlayerViewModel, messages: ReadonlyArray<LogMessage> = []) {
    vi.stubGlobal('fetch', async () => ({ok: true, json: async () => messages}));
    const log = new GameLogStore(playerView.id);
    log.update(playerView.game.generation);
    await flushPromises();
    return mount(NowPanel, {...globalConfig, props: {playerView, log}});
  }

  type Wrapper = Awaited<ReturnType<typeof createWrapper>>;

  const row = (wrapper: Wrapper, key: string) => wrapper.find(`[data-test="${key}"]`);
  const rows = (wrapper: Wrapper) => wrapper.findAll('.desktop-item').map((item) => item.attributes('data-test'));
  const title = (wrapper: Wrapper, key: string) => row(wrapper, key).find('h3').text();
  const texts = (wrapper: Wrapper, key: string) => row(wrapper, key).findAll('[data-test=text]').map((text) => text.text());

  /** What the rival's row says. `undefined` without the row. */
  function rivalMove(wrapper: Wrapper): string | undefined {
    const item = wrapper.find('[data-test=rival] li');
    return item.exists() ? item.text().replace(/[^\w ]/g, '').replace(/\s+/g, ' ').trim() : undefined;
  }

  for (const run of [
    {name: 'nothing', overrides: {}, expected: []},
    {name: 'heat', overrides: {options: [PASS, CONVERT_HEAT]}, expected: ['heat']},
    {name: 'plants', overrides: {options: [CONVERT_PLANTS]}, expected: ['greenery']},
    {name: 'milestones', overrides: {claimable: ['Mayor', 'Builder'], claimed: ['Builder']}, expected: ['Mayor']},
    {name: 'no milestones left', overrides: {claimable: ['Mayor'], claimed: ['Builder', 'Planner', 'Gardener']}, expected: []},
    {name: 'playable cards', overrides: {options: [recorded('Play project card')]}, expected: ['cards']},
    {name: 'card actions', overrides: {options: [CARD_ACTION]}, expected: ['card-actions']},
    {name: 'only used card actions', overrides: {options: [{...CARD_ACTION, cards: CARD_ACTION.cards.slice(1)}]}, expected: []},
    {name: 'a trade', overrides: {options: [recorded('Trade with a colony tile')]}, expected: ['trade']},
    {name: 'a global event', overrides: {hasEvent: true}, expected: ['event']},
    {name: 'a rival\'s turn', overrides: {fixture: rivalsTurn, claimable: ['Mayor'], hasEvent: true}, expected: ['Mayor', 'event']},
  ] satisfies ReadonlyArray<{name: string, overrides: Overrides, expected: unknown}>) {
    it('has rows only for what applies: ' + run.name, async () => {
      expect(rows(await createWrapper(view(run.overrides)))).deep.eq(run.expected);
    });
  }

  it('has the most important rows first', async () => {
    const options = [recorded('Trade with a colony tile'), CARD_ACTION, recorded('Play project card'), CONVERT_PLANTS, CONVERT_HEAT];
    const wrapper = await createWrapper(view({options, claimable: ['Mayor'], hasEvent: true}), [PLAYED_ANTS]);

    expect(rows(wrapper)).deep.eq(['heat', 'greenery', 'Mayor', 'cards', 'card-actions', 'trade', 'event', 'rival']);
    expect(texts(wrapper, 'greenery')).deep.eq(['Convert 7 plants into greenery', 'Oxygen +1%, TR +1']);
    expect(title(wrapper, 'Mayor')).eq('Milestone: Mayor');
    expect(texts(wrapper, 'Mayor')).deep.eq(['Requirement met', 'Base price: 8 M€']);
    expect(texts(wrapper, 'cards')).deep.eq(['4 of 7 in hand']);
    expect(texts(wrapper, 'card-actions')).deep.eq(['Unused: 1']);
    expect(texts(wrapper, 'trade')).deep.eq(['Pay 9 M€']);
    expect(title(wrapper, 'event')).eq('Next event: Red Influence');
    const images = wrapper.findAll('img').map((image) => image.attributes('src') ?? '');
    expect(images).has.length(7);
    expect(images.filter((image) => !existsSync(image))).is.empty;
  });

  for (const run of [
    {name: 'something to do', overrides: {options: [CONVERT_HEAT]}, expected: 'The main moves in this turn.'},
    {name: 'only news', overrides: {hasEvent: true}, expected: 'Nothing stands out now. All your actions are in the Actions panel.'},
    {name: 'a rival\'s turn', overrides: {fixture: rivalsTurn}, expected: undefined},
  ]) {
    it('introduces the moves of the own turn: ' + run.name, async () => {
      const lead = (await createWrapper(view(run.overrides))).find('[data-test=lead]');

      expect(lead.exists() ? lead.text() : undefined).eq(run.expected);
    });
  }

  for (const run of [
    {name: 'usual', option: CONVERT_HEAT, expected: {text: 'Convert 8 heat into temperature', warning: true}},
    {name: 'with a policy', option: KELVINISTS_HEAT, expected: {text: 'Convert 6 heat into temperature (Turmoil Kelvinists)', warning: false}},
  ]) {
    it('converts heat: ' + run.name, async () => {
      const wrapper = await createWrapper(view({options: [PASS, run.option]}));
      expect(texts(wrapper, 'heat')).deep.eq([run.expected.text, 'Temperature +2°C, TR +1']);
      expect(row(wrapper, 'heat').find('[data-test=warnings]').exists()).eq(run.expected.warning);

      await row(wrapper, 'heat').find('[data-test=button]').trigger('click');

      expect(wrapper.emitted('respond')).deep.eq([[{type: 'or', index: 1, response: {type: 'option'}}]]);
    });
  }

  for (const run of [
    {key: 'greenery', expected: ['actions', 'greenery']},
    {key: 'Mayor', expected: ['goals']},
    {key: 'cards', expected: ['cards']},
    {key: 'card-actions', expected: ['actions', 'cardActions']},
    {key: 'trade', expected: ['colonies']},
    {key: 'event', expected: ['politics']},
    {key: 'rival', expected: ['players', 'log']},
  ]) {
    it('leads to more about: ' + run.key, async () => {
      const options = [recorded('Trade with a colony tile'), CARD_ACTION, recorded('Play project card'), CONVERT_PLANTS];
      const wrapper = await createWrapper(view({options, claimable: ['Mayor'], hasEvent: true}), [PLAYED_ANTS]);

      await row(wrapper, run.key).find('[data-test=button]').trigger('click');

      expect(wrapper.emitted('open')).deep.eq([run.expected]);
      expect(wrapper.emitted('respond')).is.undefined;
    });
  }

  for (const run of [
    {name: 'nothing yet', messages: [], expected: undefined},
    {name: 'a card', messages: [message('${0} passed', 'red'), PLAYED_ANTS], expected: 'player1 played Ants'},
    {
      name: 'followed by its results',
      messages: [PLAYED_ANTS, message('${0} lost ${1}:i:tr:', 'red', {type: LogMessageDataType.RAW_STRING, value: '1'}), message('${0} ended turn', 'blue')],
      expected: 'player1 played Ants',
    },
    {name: 'followed by the own move', messages: [PLAYED_ANTS, message('${0} passed', 'yellow')], expected: 'player1 played Ants'},
    {
      name: 'a trade',
      messages: [
        PLAYED_ANTS,
        message('${0} spent ${1} energy to trade with ${2}', 'red', {type: LogMessageDataType.RAW_STRING, value: '3'}, {type: LogMessageDataType.RAW_STRING, value: 'Io'}),
      ],
      expected: 'player2 spent 3 energy to trade with Io',
    },
    {name: 'only the own move', messages: [message('${0} passed', 'yellow')], expected: undefined},
    {name: 'without a player', messages: [new LogMessage(LogMessageType.NEW_GENERATION, 'Generation', [])], expected: undefined},
  ]) {
    it('shows the last move of a rival: ' + run.name, async () => {
      expect(rivalMove(await createWrapper(view(), run.messages))).eq(run.expected);
    });
  }

  it('passes on a click on a space in the last move', async () => {
    const wrapper = await createWrapper(view(), [message('${0} claimed ${1}', 'blue', {type: LogMessageDataType.SPACE, value: '16'})]);

    await wrapper.find('.log-space-id').trigger('click');

    expect(wrapper.emitted('spaceClicked')).deep.eq([['16']]);
  });

  it('is translated to Polish', async () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest({...agendas, ...baseCards, ...logMessages, ...turmoilEvents, ...ui});
    const log = vi.spyOn(console, 'log');
    const options = [recorded('Trade with a colony tile'), CARD_ACTION, recorded('Play project card'), CONVERT_PLANTS, CONVERT_HEAT];

    const wrapper = await createWrapper(view({options, claimable: ['Gardener'], hasEvent: true}), [PLAYED_ANTS]);

    expect(wrapper.find('[data-test=lead]').text()).eq('Najważniejsze ruchy w tej turze.');
    expect(wrapper.findAll('h3').map((heading) => heading.text())).deep.eq([
      'Ogrzej planetę',
      'Zasadź zieleń',
      'Tytuł: Ogrodnik',
      'Karty do zagrania',
      'Akcje z kart',
      'Statek handlowy',
      'Następne wydarzenie: Wpływy Czerwonych',
      'Ostatni ruch rywala',
    ]);
    expect(texts(wrapper, 'cards')).deep.eq(['4 z 7 w ręce']);
    expect(texts(wrapper, 'event')[0]).matches(/^Po tym pokoleniu: /);
    await wrapper.setProps({playerView: view()});
    expect(wrapper.find('[data-test=lead]').text()).contains('Nic się teraz nie wyróżnia.');
    expect(log.mock.calls.map(([message]) => String(message)).filter((message) => message.includes('please translate'))).is.empty;
  });
});
