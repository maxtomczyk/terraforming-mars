import {flushPromises, mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import GameEnd from '@/client/components/GameEnd.vue';
import GameLogList from '@/client/components/desktop/GameLogList.vue';
import MarsMap from '@/client/components/desktop/MarsMap.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {Color} from '@/common/Color';
import {VictoryPointsBreakdown} from '@/common/game/VictoryPointsBreakdown';
import {GameModel} from '@/common/models/GameModel';
import {PublicPlayerModel, ViewModel} from '@/common/models/PlayerModel';
import {globalConfig} from './getLocalVue';
import {fakeGameModel, fakeGameOptionsModel, fakePlayerViewModel, fakePublicPlayerModel} from './testHelpers';

describe('GameEnd', () => {
  let requests: Array<string>;

  beforeEach(() => {
    requests = [];
    vi.stubGlobal('fetch', async (url: string) => {
      requests.push(url);
      return {ok: true, json: async () => []};
    });
    // jsdom has no layout.
    vi.stubGlobal('ResizeObserver', class {
      public observe() {}
      public disconnect() {}
    });
  });
  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
    setTranslationsForTest(undefined);
    vi.unstubAllGlobals();
  });

  function player(name: string, color: Color, points: Partial<VictoryPointsBreakdown>, overrides?: Partial<PublicPlayerModel>): PublicPlayerModel {
    const model = fakePublicPlayerModel({name, color, id: `p-${color}`});
    return {...model, victoryPointsBreakdown: {...model.victoryPointsBreakdown, ...points}, ...overrides};
  }

  const OLA = player('Ola', 'green', {
    total: 70,
    terraformRating: 40,
    milestones: 5,
    awards: 2,
    greenery: 8,
    city: 4,
    victoryPoints: 11,
    detailsCards: [{cardName: 'Ants', victoryPoint: 3}],
    detailsMilestones: [{message: 'Claimed ${0} milestone', messageArgs: ['Mayor'], victoryPoint: 5}],
    detailsAwards: [{message: '${0} place for ${1} award (funded by ${2})', messageArgs: ['2nd', 'Banker', 'Marek'], victoryPoint: 2}],
  }, {megacredits: 12, actionsTakenThisGame: 34});
  const MAREK = player('Marek', 'blue', {
    total: 81,
    detailsAwards: [{message: '${0} place for ${1} award (funded by ${2})', messageArgs: ['1st', 'Banker', 'Marek'], victoryPoint: 5}],
  });

  function createWrapper(players: Array<PublicPlayerModel>, game?: Partial<GameModel>, thisPlayer: PublicPlayerModel | undefined = players[0]) {
    return mount(GameEnd, {
      ...globalConfig,
      global: {...globalConfig.global, stubs: {MoonBoard: true, VictoryPointChart: true}},
      props: {
        participant: {
          ...fakePlayerViewModel(),
          players,
          thisPlayer,
          game: {...fakeGameModel(), generation: 12, ...game},
        } as ViewModel,
      },
    });
  }

  function textOf(wrapper: ReturnType<typeof createWrapper>, selector: string): string {
    return wrapper.find(selector).text().replace(/\s+/g, ' ');
  }

  it('ranks the players by points, with links to their games', () => {
    const rows = createWrapper([OLA, MAREK]).findAll('[data-test=ranking] [data-test=player]');

    expect(rows.map((row) => [row.find('a').text(), row.find('a').attributes('href'), row.find('[data-test=total]').text()])).deep.eq([
      ['Marek', 'player?id=p-blue&noredirect', '81'],
      ['Ola', 'player?id=p-green&noredirect', '70'],
    ]);
    expect(rows.map((row) => row.classes('game-end-winner'))).deep.eq([true, false]);
  });

  it('shows where the points of a player come from', () => {
    const cells = createWrapper([OLA]).findAll('[data-test=ranking] tbody td');

    expect(cells.map((cell) => [cell.attributes('data-test'), cell.text()])).deep.eq([
      ['tr', '40'], ['greenery', '8'], ['city', '4'], ['cards', '11'], ['milestones', '5'], ['awards', '2'], ['total', '70'],
      ['megacredits', '12'], ['actions', '34'],
    ]);
  });

  it('has the columns of the expansions and variants only in games with them', () => {
    const gameOptions = {
      ...fakeGameOptionsModel(),
      showTimers: true,
      escapeVelocity: {thresholdMinutes: 30, bonusSectionsPerAction: 2, penaltyPeriodMinutes: 2, penaltyVPPerPeriod: 1},
    };
    const wrapper = createWrapper([OLA, MAREK], {
      gameOptions,
      moon: {spaces: [], habitatRate: 0, miningRate: 0, logisticRate: 0},
    });

    const keys = wrapper.find('[data-test=player]').findAll('td').map((cell) => cell.attributes('data-test'));
    expect(keys).deep.eq(['tr', 'greenery', 'city', 'moon-roads', 'moon-habitats', 'moon-mines', 'cards', 'milestones', 'awards', 'escape',
      'total', 'megacredits', 'time', 'actions']);
  });

  for (const run of [
    {name: 'a rival', players: [OLA, MAREK], title: 'Marek wins with a score of 81', subtitle: 'Lead over the second place: 11 VP.'},
    {name: 'this player', players: [MAREK, OLA], title: 'You win with a score of 81', subtitle: 'Lead over the second place: 11 VP.'},
    {
      name: 'a player with more M€',
      players: [OLA, {...MAREK, victoryPointsBreakdown: OLA.victoryPointsBreakdown, megacredits: 13}],
      title: 'Marek wins with a score of 70',
      subtitle: 'The points are equal, so the M€ decide.',
    },
    {
      name: 'several players',
      players: [OLA, {...MAREK, victoryPointsBreakdown: OLA.victoryPointsBreakdown, megacredits: 12}],
      title: 'Marek, Ola win with a score of 70',
      subtitle: '',
    },
  ]) {
    it('tells who won: ' + run.name, () => {
      const wrapper = createWrapper(run.players);

      expect(textOf(wrapper, '[data-test=title]')).eq(run.title);
      expect(textOf(wrapper, '[data-test=subtitle]')).eq(`${run.subtitle} The game ended after 12 generations.`.trim());
    });
  }

  it('does not translate the name of the winner', () => {
    setTranslationsForTest({'Marek': 'Mark'});

    expect(textOf(createWrapper([OLA, MAREK]), '[data-test=title]')).includes('Marek');
  });

  it('tells a spectator who won', () => {
    const wrapper = mount(GameEnd, {
      ...globalConfig,
      global: {...globalConfig.global, stubs: {MoonBoard: true, VictoryPointChart: true}},
      props: {
        participant: {game: fakeGameModel(), players: [OLA, MAREK], id: 's-spectator', color: 'neutral', thisPlayer: undefined} as ViewModel,
      },
    });

    expect(wrapper.find('[data-test=title]').text()).eq('Marek wins with a score of 81');
  });

  it('shows the green planet only when Mars is terraformed', () => {
    const terraformed = createWrapper([OLA, MAREK], {isTerraformed: true});
    const other = createWrapper([OLA, MAREK], {isTerraformed: false});

    expect(terraformed.classes()).includes('game-end-container--terraformed');
    expect(textOf(terraformed, '[data-test=subtitle]')).includes('The planet is ready after 12 generations.');
    expect(other.classes()).does.not.include('game-end-container--terraformed');
  });

  for (const run of [
    {isSoloModeWin: true, title: 'You win!', shown: 'solo-win', hidden: 'solo-loss'},
    {isSoloModeWin: false, title: 'Sorry, you lose.', shown: 'solo-loss', hidden: 'solo-win'},
  ]) {
    it('has a message for a solo game: ' + run.title, () => {
      const wrapper = createWrapper([OLA], {isSoloModeWin: run.isSoloModeWin});

      expect(wrapper.find('[data-test=title]').text()).eq(run.title);
      expect(wrapper.find(`[data-test=${run.shown}]`).exists()).is.true;
      expect(wrapper.find(`[data-test=${run.hidden}]`).exists()).is.false;
    });
  }

  it('lists the claimed milestones and the winners of the awards', () => {
    const wrapper = createWrapper([OLA, MAREK], {
      milestones: [
        {name: 'Mayor', playerName: 'Ola', color: 'green', scores: []},
        {name: 'Gardener', playerName: undefined, color: undefined, scores: []},
      ],
      awards: [
        {name: 'Banker', playerName: 'Ola', color: 'green', scores: []},
        {name: 'Scientist', playerName: undefined, color: undefined, scores: []},
      ],
    });

    expect(wrapper.findAll('[data-test=goal]').map((goal) => goal.text().replace(/\s+/g, ' '))).deep.eq(['Mayor Ola', 'Award: Banker Marek']);
  });

  it('lists every source of points of each player', () => {
    const details = createWrapper([OLA, MAREK]).findAll('[data-test=details]')[1];

    expect(details.findAll('dl > div').map((row) => [row.find('dt').text(), row.find('dd').text()])).deep.eq([
      ['Ants', '3'],
      ['Claimed Mayor milestone', '5'],
      ['2nd place for Banker award (funded by Marek)', '2'],
    ]);
  });

  it('shows what each player did for the global parameters', () => {
    const wrapper = createWrapper([{...OLA, globalParameterSteps: {temperature: 4, oceans: 2}}, MAREK]);

    const rows = wrapper.findAll('[data-test=contributions] tbody tr');
    expect(rows.map((row) => row.findAll('td').map((cell) => cell.text()))).deep.eq([['4', '0', '2', '6'], ['0', '0', '0', '0']]);
  });

  it('has the links to a new game, the main page and the log', () => {
    const links = createWrapper([OLA, MAREK]).findAll('.game-end-link[href]').map((link) => link.attributes('href'));

    expect(links).deep.eq(['new-game', '.', 'end_game_log?id=p-blue-id']);
  });

  it('shows the board and the log of the last generation', async () => {
    const wrapper = createWrapper([OLA, MAREK]);
    await flushPromises();

    expect(wrapper.findComponent(MarsMap).exists()).is.true;
    expect(wrapper.findComponent(GameLogList).exists()).is.true;
    expect(requests).has.length(1);
    expect(requests[0]).includes('id=p-blue-id').and.includes('generation=12');
  });

  it('scrolls to the board', async () => {
    const scrolledTo: Array<Element> = [];
    Element.prototype.scrollIntoView = function() {
      scrolledTo.push(this);
    };
    const wrapper = createWrapper([OLA, MAREK]);

    await wrapper.find('[data-test=to-board]').trigger('click');

    expect(scrolledTo).has.length(1);
    expect(scrolledTo[0].contains(wrapper.findComponent(MarsMap).element)).is.true;
  });

  for (const run of [
    {width: 390, expected: {ranking: [], details: ['M€ 12', 'Actions taken this game 34'], zoomable: true}},
    {width: 760, expected: {ranking: ['12', '34'], details: [], zoomable: false}},
  ]) {
    it(`has the columns that don't count towards the score where there is room at ${run.width}px`, () => {
      vi.stubGlobal('innerWidth', run.width);
      const wrapper = createWrapper([OLA, MAREK]);
      const ranking = wrapper.findAll('[data-test=ranking] [data-test=player]')[1];
      const details = wrapper.findAll('[data-test=details]')[1];

      expect(ranking.findAll('.game-end-other').map((cell) => cell.text())).deep.eq(run.expected.ranking);
      expect(ranking.find('[data-test=total]').text()).eq('70');
      expect(details.findAll('[data-test=other] > div').map((row) => `${row.find('dt').text()} ${row.find('dd').text()}`)).deep.eq(run.expected.details);
      expect(wrapper.findComponent(MarsMap).props('zoomable')).eq(run.expected.zoomable);
    });
  }
});
