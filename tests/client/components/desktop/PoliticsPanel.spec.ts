import {existsSync} from 'fs';
import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import PoliticsPanel from '@/client/components/desktop/PoliticsPanel.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {allGlobalEventNames, getGlobalEventOrThrow} from '@/client/turmoil/ClientGlobalEventManifest';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {InputResponse} from '@/common/inputs/InputResponse';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {PlayerInputModel} from '@/common/models/PlayerInputModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {TurmoilModel} from '@/common/models/TurmoilModel';
import {PartyName} from '@/common/turmoil/PartyName';
import {PolicyId} from '@/common/turmoil/Types';
import {GlobalEventName} from '@/common/turmoil/globalEvents/GlobalEventName';
import agendas from '@/locales/pl/agendas.json';
import promoCards from '@/locales/pl/promo_cards.json';
import turmoilTexts from '@/locales/pl/turmoil.json';
import turmoilEvents from '@/locales/pl/turmoil_events.json';
import ui from '@/locales/pl/ui.json';
import uiCards from '@/locales/pl/UI_cards.json';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import ownTurn from './fixtures/own-turn.json';
import placement from './fixtures/placement.json';
import rivalsTurn from './fixtures/rivals-turn.json';

const {MARS, SCIENTISTS, UNITY, KELVINISTS, REDS, GREENS} = PartyName;

const PASS: PlayerInputModel = {type: 'option', title: 'Pass for this generation', buttonLabel: 'Pass'};
const USE_POLICY: PlayerInputModel = {
  type: 'option',
  title: {
    message: '${0} (Turmoil ${1})',
    data: [
      {type: LogMessageDataType.STRING, value: 'Pay 10 M€ to draw 3 cards'},
      {type: LogMessageDataType.PARTY, value: SCIENTISTS},
    ],
  },
  buttonLabel: 'Pay',
};

function sendDelegate(price: string, parties: ReadonlyArray<PartyName> = Object.values(PartyName)): PlayerInputModel {
  return {type: 'party', title: `Send a delegate in an area (${price})`, buttonLabel: 'Send delegate', parties: [...parties]};
}

describe('PoliticsPanel', () => {
  useFakeLocalStorage();

  beforeEach(() => PreferencesManager.resetForTest());
  afterEach(() => {
    setTranslationsForTest(undefined);
    global.localStorage.clear();
    PreferencesManager.resetForTest();
    vi.restoreAllMocks();
  });

  type Overrides = {
    fixture?: unknown,
    /** Replaces the action menu, if the fixture has one. */
    options?: ReadonlyArray<PlayerInputModel>,
    turmoil?: Partial<TurmoilModel>,
  };

  /** A recorded game, where Mars First rules and Greens are dominant. This player is yellow, but blue on a rival's turn. */
  function view({fixture = ownTurn, options, turmoil}: Overrides = {}): PlayerViewModel {
    const playerView = structuredClone(fixture) as PlayerViewModel;
    playerView.game.turmoil = {...structuredClone(ownTurn.game.turmoil) as unknown as TurmoilModel, ...turmoil};
    if (options !== undefined && playerView.waitingFor?.type === 'or') {
      playerView.waitingFor.options = [...options];
    }
    return playerView;
  }

  function createWrapper(playerView: PlayerViewModel) {
    return mount(PoliticsPanel, {...globalConfig, props: {playerView, turmoil: playerView.game.turmoil as TurmoilModel}});
  }

  type Wrapper = ReturnType<typeof createWrapper>;

  const find = (wrapper: Wrapper, ...tests: ReadonlyArray<string>) => wrapper.find(tests.map((test) => `[data-test="${test}"]`).join(' '));
  const labels = (wrapper: Wrapper, ...tests: ReadonlyArray<string>) =>
    wrapper.findAll(tests.map((test) => `[data-test="${test}"]`).join(' ')).map((element) => element.attributes('aria-label'));

  function text(wrapper: Wrapper, ...tests: ReadonlyArray<string>): string | undefined {
    const element = find(wrapper, ...tests);
    return element.exists() ? element.text().replace(/\s+/g, ' ') : undefined;
  }

  function responses(wrapper: Wrapper): Array<InputResponse> {
    return (wrapper.emitted<[InputResponse]>('respond') ?? []).map(([response]) => response);
  }

  /** The state of a game where the Scientists rule with `policyId`. */
  function rulingScientists(policyId: PolicyId): Partial<TurmoilModel> {
    const turmoil = structuredClone(ownTurn.game.turmoil) as unknown as TurmoilModel;
    if (turmoil.politicalAgendas !== undefined) {
      turmoil.politicalAgendas.scientists = {bonusId: 'sb01', policyId};
    }
    return {ruling: SCIENTISTS, politicalAgendas: turmoil.politicalAgendas};
  }

  it('sends a delegate to a party', async () => {
    const wrapper = createWrapper(view({options: [PASS, sendDelegate('5 M€')]}));
    expect(find(wrapper, UNITY, 'send').attributes()).includes({'title': 'A delegate costs 5 M€', 'aria-label': 'Unity: Send delegate, A delegate costs 5 M€'});

    await find(wrapper, UNITY, 'send').trigger('click');

    expect(responses(wrapper)).deep.eq([{type: 'or', index: 1, response: {type: 'party', partyName: UNITY}}]);
  });

  for (const run of [
    {name: 'a rival\'s turn', overrides: {fixture: rivalsTurn}, expected: 'Not your turn'},
    {name: 'placing a tile', overrides: {fixture: placement}, expected: 'Choose a space on the map first'},
    {name: 'no money', overrides: {options: [PASS]}, expected: 'Not enough M€'},
    {name: 'no delegates', overrides: {options: [PASS], turmoil: {reserve: []}}, expected: 'You have no delegates left'},
    {name: 'another party', overrides: {options: [sendDelegate('5 M€', [REDS])]}, expected: 'Not available now'},
  ]) {
    it('explains why a delegate can\'t be sent: ' + run.name, async () => {
      const wrapper = createWrapper(view(run.overrides));

      expect(find(wrapper, UNITY, 'send').attributes()).includes({'disabled': '', 'title': run.expected, 'aria-label': `Unity: Send delegate, ${run.expected}`});
    });
  }

  for (const run of [
    {name: 'from the reserve', overrides: {options: [sendDelegate('5 M€')]}, expected: 'A delegate costs 5 M€'},
    {name: 'with a discount', overrides: {options: [sendDelegate('3 M€')]}, expected: 'A delegate costs 3 M€'},
    {name: 'from the lobby', overrides: {options: [sendDelegate('from lobby')], turmoil: {lobby: ['yellow']}}, expected: 'Your delegate in the lobby is free'},
    {name: 'from the lobby, on a rival\'s turn', overrides: {fixture: rivalsTurn, turmoil: {lobby: ['blue']}}, expected: 'Your delegate in the lobby is free'},
    {name: 'unknown', overrides: {fixture: rivalsTurn, turmoil: {lobby: []}}, expected: undefined},
  ] as ReadonlyArray<{name: string, overrides: Overrides, expected: string | undefined}>) {
    it('shows the price of a delegate: ' + run.name, () => {
      const wrapper = createWrapper(view(run.overrides));

      const expected = ['Next event: Red Influence', run.expected].filter((part) => part !== undefined);
      expect(text(wrapper, 'lead')).eq(expected.join(' · '));
    });
  }

  it('shows the ruling and the dominant party', () => {
    const parties = Object.values(PartyName);
    const wrapper = createWrapper(view());
    expect(parties.map((party) => text(wrapper, party, 'status')))
      .deep.eq(parties.map((party) => party === MARS ? 'Ruling Party' : party === GREENS ? 'Dominant Party' : undefined));

    expect(text(createWrapper(view({turmoil: {dominant: MARS}})), MARS, 'status')).eq('Ruling Party · Dominant Party');
  });

  it('shows leaders and delegates', () => {
    const parties: TurmoilModel['parties'] = [
      {name: REDS, partyLeader: 'blue', delegates: [{color: 'blue', number: 2}, {color: 'yellow', number: 1}]},
      {name: GREENS, partyLeader: 'neutral', delegates: [{color: 'neutral', number: 3}]},
      {name: UNITY, partyLeader: undefined, delegates: []},
    ];
    const wrapper = createWrapper(view({turmoil: {parties}}));

    expect(parties.map(({name}) => text(wrapper, name, 'leader'))).deep.eq(['Party leader: player1', 'Party leader: Neutral', undefined]);
    expect(parties.map(({name}) => labels(wrapper, name, 'delegates'))).deep.eq([['player1: 2', 'You: 1'], ['Neutral: 3'], []]);
    expect(parties.map(({name}) => find(wrapper, name).findAll('.desktop-politics-delegate').length)).deep.eq([3, 3, 0]);
  });

  it('shows the chairman, influence, the lobby and the reserve', () => {
    const playerView = view({
      turmoil: {
        chairman: 'neutral',
        lobby: ['yellow', 'blue'],
        reserve: [{color: 'yellow', number: 0}, {color: 'neutral', number: 9}],
      },
    });
    playerView.players.forEach((player, index) => player.influence = index);
    const wrapper = createWrapper(playerView);

    expect(text(wrapper, 'chairman')).eq('Chairman: Neutral');
    expect(labels(wrapper, 'influence', 'holder'))
      .deep.eq(playerView.players.map(({name, color}, index) => `${color === 'yellow' ? 'You' : name}: ${index}`));
    expect(labels(wrapper, 'lobby', 'holder')).deep.eq(['You', 'player1']);
    expect(labels(wrapper, 'reserve', 'holder')).deep.eq(['You: 0', 'Neutral: 9']);
  });

  it('says when the lobby is empty and there is no chairman', () => {
    const wrapper = createWrapper(view({turmoil: {chairman: undefined, lobby: []}}));

    expect(text(wrapper, 'chairman')).eq('Chairman: none');
    expect(text(wrapper, 'lobby')).eq('Lobby: none');
  });

  it('shows what a party does', () => {
    const wrapper = createWrapper(view());

    expect(find(wrapper, GREENS).findAll('[data-test=effect]').map((effect) => effect.text())).deep.eq([
      'Policy: When you place a greenery tile, gain 4 M€',
      'Bonus: Gain 1 M€ for each plant, microbe and animal tag you have',
    ]);
  });

  it('takes the action of the ruling policy', async () => {
    const wrapper = createWrapper(view({options: [PASS, USE_POLICY], turmoil: rulingScientists('sp01')}));
    expect(text(wrapper, SCIENTISTS, 'policy-action', 'effect')).eq('Policy: Pay 10 M€ to draw 3 cards');
    expect(find(wrapper, SCIENTISTS, 'users').exists()).to.be.false;
    expect(wrapper.findAll('[data-test=use]')).has.length(1);

    await find(wrapper, SCIENTISTS, 'use').trigger('click');

    expect(responses(wrapper)).deep.eq([{type: 'or', index: 1, response: {type: 'option'}}]);
  });

  for (const run of [
    {name: 'a rival\'s turn', fixture: rivalsTurn, used: false, count: 0, expected: 'Not your turn'},
    {name: 'not offered', fixture: ownTurn, used: false, count: 0, expected: 'Not available now'},
    {name: 'used once', fixture: ownTurn, used: true, count: 0, expected: 'Already used in this generation'},
    {name: 'used up', fixture: rivalsTurn, used: false, count: 3, expected: 'Already used in this generation'},
    {name: 'can be used again', fixture: ownTurn, used: false, count: 2, expected: 'Not available now'},
  ]) {
    it('explains why the policy can\'t be used: ' + run.name, () => {
      const playerView = view({fixture: run.fixture, options: [PASS]});
      const rival = playerView.players.find(({color}) => color !== playerView.thisPlayer.color)!;
      Object.assign(playerView.game.turmoil!, rulingScientists('sp01'), {
        policyActionUsers: [
          {color: playerView.thisPlayer.color, turmoilPolicyActionUsed: run.used, politicalAgendasActionUsedCount: run.count},
          {color: rival.color, turmoilPolicyActionUsed: true, politicalAgendasActionUsedCount: 0},
        ],
      });
      const wrapper = createWrapper(playerView);

      expect(find(wrapper, SCIENTISTS, 'use').attributes()).includes({disabled: '', title: run.expected});
      const count = run.count + (run.used ? 1 : 0);
      expect(labels(wrapper, SCIENTISTS, 'users', 'holder')).deep.eq([...(count === 0 ? [] : [`You: ${count}`]), `${rival.name}: 1`]);
    });
  }

  it('has no button for a policy that is not an action', () => {
    const wrapper = createWrapper(view({turmoil: rulingScientists('sp02')}));

    expect(find(wrapper, 'policy-action').exists()).to.be.false;
    expect(text(wrapper, SCIENTISTS, 'effect')).eq('Policy: Your global requirements are +/- 2 steps');
  });

  it('shows the three events in the order they take effect', () => {
    const wrapper = createWrapper(view());

    const keys = ['current', 'coming', 'distant'];
    expect(keys.map((key) => find(wrapper, key).find('h3').text())).deep.eq(['Red Influence', 'Eco Sabotage', 'Solarnet Shutdown']);
    expect(keys.map((key) => text(wrapper, key, 'time')))
      .deep.eq(['Current: after this generation', 'Coming: after the next generation', 'Distant: two generations from now']);
    expect(text(wrapper, 'coming', 'description')).eq('Lose all plants except 3 + influence.');
    const {currentDelegate} = getGlobalEventOrThrow(GlobalEventName.ECO_SABOTAGE);
    expect(text(wrapper, 'coming', 'delegate')).eq('A neutral delegate will join: ' + currentDelegate);
    // It joined when the event became the current one.
    expect(find(wrapper, 'current', 'delegate').exists()).to.be.false;
  });

  it('has no current event in the first generation', () => {
    const wrapper = createWrapper(view({fixture: rivalsTurn, turmoil: {current: undefined, lobby: []}}));

    expect(find(wrapper, 'current').exists()).to.be.false;
    expect(find(wrapper, 'coming').exists()).to.be.true;
    expect(find(wrapper, 'lead').exists()).to.be.false;
  });

  it('has images for every party', () => {
    const images = createWrapper(view()).findAll('img').map((image) => image.attributes('src') ?? '');

    expect(new Set(images)).has.property('size').greaterThan(Object.values(PartyName).length);
    expect(images.filter((image) => !existsSync(image))).is.empty;
  });

  it('is translated to Polish', () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    // One event shares its name with a promo card.
    setTranslationsForTest({...promoCards, ...uiCards, ...turmoilTexts, ...turmoilEvents, ...agendas, ...ui});
    const log = vi.spyOn(console, 'log');

    const wrapper = createWrapper(view({options: [sendDelegate('5 M€'), USE_POLICY], turmoil: rulingScientists('sp01')}));
    expect(text(wrapper, 'lead')).eq('Następne wydarzenie: Wpływy Czerwonych · Delegat kosztuje 5 M€');
    expect(find(wrapper, KELVINISTS, 'send').attributes('aria-label')).eq('Kelwiniści: Wyślij delegata, Delegat kosztuje 5 M€');
    expect(text(wrapper, SCIENTISTS, 'status')).eq('Partia rządząca');

    createWrapper(view({options: [PASS], turmoil: {lobby: ['yellow'], chairman: undefined}}));
    createWrapper(view({options: [PASS], turmoil: {reserve: []}}));
    // Nothing in the Underworld expansion has a Polish translation.
    const events = [...allGlobalEventNames()].filter((name) => getGlobalEventOrThrow(name).module !== 'underworld');
    for (const current of events) {
      createWrapper(view({turmoil: {current}}));
    }

    expect(log.mock.calls.map(([message]) => String(message)).filter((message) => message.includes('please translate'))).is.empty;
  });
});
