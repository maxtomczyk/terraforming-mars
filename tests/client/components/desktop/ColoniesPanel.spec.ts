import {existsSync} from 'fs';
import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import {allColonyNames} from '@/client/colonies/ClientColonyManifest';
import Colony from '@/client/components/colonies/Colony.vue';
import ColoniesPanel from '@/client/components/desktop/ColoniesPanel.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {CardName} from '@/common/cards/CardName';
import {ColonyName} from '@/common/colonies/ColonyName';
import {InputResponse} from '@/common/inputs/InputResponse';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {Message} from '@/common/logs/Message';
import {ColonyModel} from '@/common/models/ColonyModel';
import {PlayerInputModel} from '@/common/models/PlayerInputModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import colonies from '@/locales/pl/colonies.json';
import logMessages from '@/locales/pl/log_messages.json';
import ui from '@/locales/pl/ui.json';
import uiCards from '@/locales/pl/UI_cards.json';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import ownTurn from './fixtures/own-turn.json';
import placement from './fixtures/placement.json';
import rivalsTurn from './fixtures/rivals-turn.json';

const PASS: PlayerInputModel = {type: 'option', title: 'Pass for this generation', buttonLabel: 'Pass'};

const PAY_ENERGY = fee('Pay ${0} energy', '3');
const PAY_TITANIUM = fee('Pay ${0} titanium', '3');
const PAY_MEGACREDITS = fee('Pay ${0} M€', '9');

function fee(message: string, value: string): Message {
  return {message, data: [{type: LogMessageDataType.RAW_STRING, value}]};
}

function colony(name: ColonyName, overrides?: Partial<ColonyModel>): ColonyModel {
  return {name, colonies: [], isActive: true, trackPosition: 1, visitors: [], ...overrides};
}

describe('ColoniesPanel', () => {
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
    /** The ways to pay for a trade. If there are none, the server doesn't offer a trade. */
    fees?: ReadonlyArray<Message>,
    initialIdx?: number,
    colonies?: ReadonlyArray<ColonyModel>,
  };

  const CERES = colony(ColonyName.CERES);
  const IO = colony(ColonyName.IO);

  /** A recorded game, where this player is yellow. The trade comes second in the menu. */
  function view({fixture = ownTurn, fees = [PAY_MEGACREDITS], initialIdx, colonies = [CERES, IO]}: Overrides = {}): PlayerViewModel {
    const playerView = structuredClone(fixture) as PlayerViewModel;
    playerView.game.colonies = [...colonies];
    if (fixture === ownTurn && playerView.waitingFor?.type === 'or') {
      const trade: PlayerInputModel = {
        type: 'and',
        title: 'Trade with a colony tile',
        buttonLabel: 'Trade',
        options: [
          {
            type: 'or',
            title: 'Pay trade fee',
            buttonLabel: 'Pay',
            options: fees.map((title) => ({type: 'option', title, buttonLabel: 'Confirm'})),
            initialIdx,
          },
          {
            type: 'colony',
            title: 'Select colony tile for trade',
            buttonLabel: 'trade',
            coloniesModel: colonies.filter(({isActive, visitors}) => isActive && visitors.length === 0),
          },
        ],
      };
      playerView.waitingFor.options = fees.length === 0 ? [PASS] : [PASS, trade];
    }
    return playerView;
  }

  function createWrapper(playerView: PlayerViewModel) {
    return mount(ColoniesPanel, {...globalConfig, props: {playerView}});
  }

  type Wrapper = ReturnType<typeof createWrapper>;

  const row = (wrapper: Wrapper, name: ColonyName) => wrapper.find(`[data-test="${name}"]`);
  const button = (wrapper: Wrapper, name: ColonyName) => row(wrapper, name).find('[data-test=button]');
  const bonus = (wrapper: Wrapper, name: ColonyName) => row(wrapper, name).find('[data-test=bonus]').text();
  const labels = (wrapper: Wrapper, test: string) => wrapper.findAll(`[data-test=${test}]`).map((element) => element.attributes('aria-label'));
  const selectedFees = (wrapper: Wrapper) => wrapper.findAll('[data-test=fee][aria-pressed=true]').map((element) => element.text());

  function responses(wrapper: Wrapper): Array<InputResponse> {
    return (wrapper.emitted<[InputResponse]>('respond') ?? []).map(([response]) => response);
  }

  function tradeResponse(index: number, colonyName: ColonyName): InputResponse {
    return {
      type: 'or',
      index: 1,
      response: {
        type: 'and',
        responses: [
          {type: 'or', index, response: {type: 'option'}},
          {type: 'colony', colonyName},
        ],
      },
    };
  }

  it('trades for the only fee', async () => {
    const wrapper = createWrapper(view());
    expect(wrapper.find('[data-test=fees]').text()).eq('Pay 9 M€');
    expect(wrapper.find('[data-test=fee]').exists()).to.be.false;
    expect(button(wrapper, ColonyName.IO).attributes('aria-label')).eq('Io: Trade, Pay 9 M€');

    await button(wrapper, ColonyName.IO).trigger('click');

    expect(responses(wrapper)).deep.eq([tradeResponse(0, ColonyName.IO)]);
  });

  it('sends the chosen fee and the colony in one answer', async () => {
    const wrapper = createWrapper(view({fees: [PAY_ENERGY, PAY_TITANIUM, PAY_MEGACREDITS]}));
    expect(wrapper.findAll('[data-test=fee]').map((fee) => fee.text())).deep.eq(['Pay 3 energy', 'Pay 3 titanium', 'Pay 9 M€']);
    expect(selectedFees(wrapper)).deep.eq(['Pay 3 energy']);

    await wrapper.findAll('[data-test=fee]')[1].trigger('click');
    expect(selectedFees(wrapper)).deep.eq(['Pay 3 titanium']);
    expect(responses(wrapper)).is.empty;
    expect(button(wrapper, ColonyName.CERES).attributes('title')).eq('Pay 3 titanium');

    await button(wrapper, ColonyName.CERES).trigger('click');
    expect(responses(wrapper)).deep.eq([tradeResponse(1, ColonyName.CERES)]);
  });

  it('answers in the order of the server\'s options', async () => {
    const playerView = view();
    if (playerView.waitingFor?.type === 'or' && playerView.waitingFor.options[1].type === 'and') {
      playerView.waitingFor.options[1].options.reverse();
    }
    const wrapper = createWrapper(playerView);

    await button(wrapper, ColonyName.IO).trigger('click');

    expect(responses(wrapper)).deep.eq([{
      type: 'or',
      index: 1,
      response: {
        type: 'and',
        responses: [
          {type: 'colony', colonyName: ColonyName.IO},
          {type: 'or', index: 0, response: {type: 'option'}},
        ],
      },
    }]);
  });

  it('selects the server\'s fee first, and again for the next menu', async () => {
    const playerView = {...view({fees: [PAY_ENERGY, PAY_MEGACREDITS], initialIdx: 1}), requestId: 'r1'};
    const wrapper = createWrapper(playerView);
    expect(selectedFees(wrapper)).deep.eq(['Pay 9 M€']);

    await wrapper.findAll('[data-test=fee]')[0].trigger('click');
    await wrapper.setProps({playerView: {...playerView}});
    expect(selectedFees(wrapper)).deep.eq(['Pay 3 energy']);

    await wrapper.setProps({playerView: {...playerView, requestId: 'r2'}});
    expect(selectedFees(wrapper)).deep.eq(['Pay 9 M€']);
  });

  for (const run of [
    {name: 'a rival\'s turn', overrides: {fixture: rivalsTurn}, expected: 'Not your turn'},
    {name: 'placing a tile', overrides: {fixture: placement}, expected: 'Choose a space on the map first'},
    {name: 'no ships', overrides: {fees: []}, trades: 1, expected: 'You have no trade ships left'},
    {name: 'not offered', overrides: {fees: []}, trades: 0, expected: 'Not available now'},
  ]) {
    it('explains why there is no trade: ' + run.name, async () => {
      const playerView = view(run.overrides);
      playerView.thisPlayer.tradesThisGeneration = run.trades ?? 0;
      const wrapper = createWrapper(playerView);

      expect(button(wrapper, ColonyName.CERES).attributes()).includes({'disabled': '', 'title': run.expected, 'aria-label': `Ceres: Trade, ${run.expected}`});
      expect(wrapper.find('[data-test=fees]').exists()).to.be.false;
    });
  }

  it('shows the ships on a colony', () => {
    const visited = colony(ColonyName.IO, {visitors: ['blue', 'yellow']});
    const wrapper = createWrapper(view({colonies: [CERES, visited]}));

    expect(row(wrapper, ColonyName.IO).find('[data-test=visitors]').text().replace(/\s+/g, ' ')).eq('Trade ship here: player1 You');
    expect(button(wrapper, ColonyName.IO).attributes()).includes({disabled: '', title: 'A trade ship is already here'});
    expect(row(wrapper, ColonyName.CERES).find('[data-test=visitors]').exists()).to.be.false;
    expect(button(wrapper, ColonyName.CERES).attributes('disabled')).to.be.undefined;
  });

  it('shows a colony that is not open yet', () => {
    const wrapper = createWrapper(view({colonies: [colony(ColonyName.TITAN, {isActive: false})]}));

    expect(row(wrapper, ColonyName.TITAN).find('[data-test=inactive]').exists()).to.be.true;
    expect(button(wrapper, ColonyName.TITAN).exists()).to.be.false;
  });

  for (const run of [
    {owners: [], expected: {owners: [], free: 3}},
    {owners: ['yellow', 'blue'], expected: {owners: ['You', 'player1'], free: 1}},
    {owners: ['blue', 'blue', 'yellow', 'blue'], expected: {owners: ['player1', 'player1', 'You', 'player1'], free: 0}},
  ] as const) {
    it('shows owners and free spaces: ' + JSON.stringify(run.owners), () => {
      const wrapper = createWrapper(view({colonies: [colony(ColonyName.CERES, {colonies: [...run.owners]})]}));

      expect(labels(wrapper, 'owner')).deep.eq(run.expected.owners);
      expect(wrapper.findAll('[data-test=free]')).has.length(run.expected.free);
    });
  }

  it('shows how many ships everyone has left', () => {
    const playerView = view();
    const [first, second] = playerView.players;
    first.fleetSize = 3;
    first.tradesThisGeneration = 1;
    // Huan blocks trading like this.
    second.tradesThisGeneration = 50;

    const counts = labels(createWrapper(playerView), 'ship-count');

    expect(counts).has.length(playerView.players.length);
    const nameOf = ({name, color}: {name: string, color: string}) => color === playerView.thisPlayer.color ? 'You' : name;
    expect(counts.slice(0, 2)).deep.eq([`${nameOf(first)}: 2`, `${nameOf(second)}: 0`]);
  });

  for (const run of [
    {name: ColonyName.CERES, trackPosition: 2, expected: 'Gain 3 steel'},
    {name: ColonyName.PLUTO, trackPosition: 6, expected: 'Draw 4 cards'},
    {name: ColonyName.ENCELADUS, trackPosition: 3, expected: 'Add 3 microbes to ANY card'},
    {name: ColonyName.EUROPA, trackPosition: 0, expected: 'Gain 1 M€ production'},
    {name: ColonyName.MERCURY, trackPosition: 3, expected: 'Gain 1 steel production'},
    {name: ColonyName.HYGIEA, trackPosition: 4, expected: 'Steal 3 plants'},
    {name: ColonyName.TERRA, trackPosition: 6, expected: 'The World Government places an ocean'},
    {name: ColonyName.KUIPER, trackPosition: 3, expected: 'Add 2 asteroids to ANY card'},
  ]) {
    it('shows what a trade gives now ' + JSON.stringify(run), () => {
      const wrapper = createWrapper(view({colonies: [colony(run.name, {trackPosition: run.trackPosition})]}));

      expect(bonus(wrapper, run.name)).eq('Trade bonus: ' + run.expected);
    });
  }

  for (const run of [
    {tableau: [], expected: false},
    {tableau: [CardName.TRADE_ENVOYS], expected: true},
  ]) {
    it('says when cards improve the trade ' + JSON.stringify(run), () => {
      const playerView = view();
      playerView.thisPlayer.tableau = run.tableau.map((name) => ({name}));

      expect(createWrapper(playerView).find('[data-test=track-note]').exists()).eq(run.expected);
    });
  }

  it('has images and the original tile for every colony', () => {
    const all = [...allColonyNames()].map((name) => colony(name));
    const wrapper = createWrapper(view({colonies: all}));

    const images = wrapper.findAll('.desktop-row img').map((image) => image.attributes('src') ?? '');
    expect(images).has.length.greaterThan(all.length);
    expect(images.filter((image) => !existsSync(image))).is.empty;
    expect(wrapper.findAllComponents(Colony)).has.length(all.length);
  });

  it('is translated to Polish', () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest({...uiCards, ...logMessages, ...colonies, ...ui, 'Kuiper': ''});
    const log = vi.spyOn(console, 'log');
    const all = [...allColonyNames()].flatMap((name) => [
      colony(name),
      colony(name, {trackPosition: 6, isActive: false}),
      colony(name, {trackPosition: 3, visitors: ['blue']}),
    ]);
    const playerView = view({colonies: all, fees: [PAY_ENERGY, PAY_MEGACREDITS]});
    playerView.thisPlayer.tableau = [{name: CardName.TRADE_ENVOYS}];

    // The original tile has texts that were never translated.
    const wrapper = mount(ColoniesPanel, {
      ...globalConfig,
      global: {...globalConfig.global, stubs: {Colony: true}},
      props: {playerView},
    });

    expect(bonus(wrapper, ColonyName.CERES)).eq('Bonus handlowy: 2 stali');
    expect(bonus(wrapper, ColonyName.MERCURY)).eq('Bonus handlowy: +1 do produkcji ciepła');
    expect(button(wrapper, ColonyName.GANYMEDE).attributes('aria-label')).eq('Ganimedes: Handluj, Wydaj 3 jednostki energii');
    expect(log.mock.calls.filter(([message]) => String(message).includes('please translate'))).is.empty;
  });
});
