import {existsSync} from 'fs';
import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import GameLogList from '@/client/components/desktop/GameLogList.vue';
import {GameLogStore} from '@/client/components/desktop/GameLogStore';
import PlayedCardList from '@/client/components/desktop/PlayedCardList.vue';
import PlayersPanel from '@/client/components/desktop/PlayersPanel.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {CardName} from '@/common/cards/CardName';
import {Tag} from '@/common/cards/Tag';
import {Color} from '@/common/Color';
import {ShowVP} from '@/common/game/ShowVP';
import {PlayerViewModel, PublicPlayerModel} from '@/common/models/PlayerModel';
import {ALL_RESOURCES} from '@/common/Resource';
import {TileType} from '@/common/TileType';
import {PartyName} from '@/common/turmoil/PartyName';
import agendas from '@/locales/pl/agendas.json';
import gameEnd from '@/locales/pl/game_end.json';
import iconography from '@/locales/pl/help_iconography.json';
import logMessages from '@/locales/pl/log_messages.json';
import turmoilTexts from '@/locales/pl/turmoil.json';
import ui from '@/locales/pl/ui.json';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import {fadesOf, FakeResizeObserver, setLayout} from './FakeScrollList';
import ownTurn from './fixtures/own-turn.json';

describe('PlayersPanel', () => {
  useFakeLocalStorage();

  beforeEach(() => {
    FakeResizeObserver.install();
    PreferencesManager.resetForTest();
    PreferencesManager.INSTANCE.set('learner_mode', false);
  });
  afterEach(() => {
    setTranslationsForTest(undefined);
    global.localStorage.clear();
    PreferencesManager.resetForTest();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  /** A recorded game of four. This player is yellow. `players` changes what is known about some of them. */
  function view(players: Partial<Record<Color, Partial<PublicPlayerModel>>> = {}): PlayerViewModel {
    const playerView = structuredClone(ownTurn) as unknown as PlayerViewModel;
    for (const player of playerView.players) {
      Object.assign(player, players[player.color]);
    }
    return playerView;
  }

  async function createWrapper(playerView: PlayerViewModel, section = 'results') {
    const wrapper = mount(PlayersPanel, {...globalConfig, props: {playerView, log: new GameLogStore(playerView.id)}});
    await wrapper.find(`[data-test=section-${section}]`).trigger('click');
    return wrapper;
  }

  type Wrapper = Awaited<ReturnType<typeof createWrapper>>;

  /** The text of `part` for every player, in the order of the columns. */
  function values(wrapper: Wrapper, row: string, part = 'value'): Array<string | undefined> {
    return wrapper.findAll(`[data-test="${row}"] td`).map((cell) => {
      const element = cell.find(`[data-test=${part}]`);
      return element.exists() ? element.text().replace(/\s+/g, ' ') : undefined;
    });
  }

  function leaders(wrapper: Wrapper, row: string): Array<number> {
    return wrapper.findAll(`[data-test="${row}"] td`)
      .flatMap((cell, index) => cell.classes('desktop-standings-leader') ? [index] : []);
  }

  const has = (wrapper: Wrapper, row: string) => wrapper.find(`[data-test="${row}"]`).exists();

  it('fades the side of the list on which there is more, in every section', async () => {
    const wrapper = await createWrapper(view());
    for (const section of ['results', 'resources', 'tags', 'cards', 'log']) {
      await wrapper.find(`[data-test=section-${section}]`).trigger('click');
      const list = wrapper.find('[data-test=standings]').element;
      expect(fadesOf(list), section).deep.eq({before: false, after: false});

      setLayout(list, {scrollTop: 0, clientHeight: 300, scrollHeight: 900});
      await FakeResizeObserver.resize(list);

      expect(fadesOf(list), section).deep.eq({before: false, after: true});
    }
  });

  it('starts with the results, in turn order', async () => {
    const wrapper = mount(PlayersPanel, {...globalConfig, props: {playerView: view(), log: new GameLogStore('p-players')}});

    expect(wrapper.findAll('[data-test=player]').map((player) => player.text())).deep.eq(['You', 'player4', 'player1', 'player2']);
    expect(wrapper.find('[data-test=turn-order]').text()).eq('Turn order: You, player4, player1, player2');
    expect(values(wrapper, 'tr')).deep.eq(['20', '19', '19', '21']);
    expect(values(wrapper, 'production')).deep.eq(['7', '7', '−2', '2']);
    expect(values(wrapper, 'city-count')).deep.eq(['2', '0', '1', '1']);
    expect(values(wrapper, 'hand')).deep.eq(['7', '7', '7', '8']);
    expect(values(wrapper, 'played')).deep.eq(view().players.map(({tableau}) => String(tableau.length)));
  });

  for (const run of [
    {showVP: 'none', expected: ['hidden', 'hidden', 'hidden', 'hidden'], expectedLeaders: []},
    {showVP: 'yours', expected: ['21', 'hidden', 'hidden', 'hidden'], expectedLeaders: []},
    {showVP: 'all', expected: ['21', '0', '0', '30'], expectedLeaders: [3]},
  ] as ReadonlyArray<{showVP: ShowVP, expected: ReadonlyArray<string>, expectedLeaders: ReadonlyArray<number>}>) {
    it('shows points only if the game does: ' + run.showVP, async () => {
      const playerView = view();
      playerView.game.gameOptions.showVP = run.showVP;
      playerView.game.gameOptions.expansions.underworld = true;
      playerView.players[3].victoryPointsBreakdown.total = 30;
      const wrapper = await createWrapper(playerView);

      expect(values(wrapper, 'points')).deep.eq(run.expected);
      expect(leaders(wrapper, 'points')).deep.eq(run.expectedLeaders);
      expect(values(wrapper, 'negative-vp').map((value) => value === 'hidden')).deep.eq(run.expected.map((value) => value === 'hidden'));
    });
  }

  for (const run of [
    {name: 'one leader', counts: [1, 3, 2, 0], expected: [1]},
    {name: 'a tie', counts: [3, 3, 2, 0], expected: [0, 1]},
    {name: 'nobody has any', counts: [0, 0, 0, 0], expected: []},
  ]) {
    it('marks who has the most: ' + run.name, async () => {
      const playerView = view();
      playerView.players.forEach((player, index) => player.citiesCount = run.counts[index]);

      expect(leaders(await createWrapper(playerView), 'city-count')).deep.eq(run.expected);
    });
  }

  it('counts the greeneries of both owners', async () => {
    const playerView = view();
    const [first, second, third, fourth] = playerView.game.spaces;
    playerView.game.spaces = [
      {...first, tileType: TileType.GREENERY, color: 'yellow'},
      {...second, tileType: TileType.WETLANDS, color: 'yellow', coOwner: 'red'},
      {...third, tileType: TileType.CITY, color: 'green'},
      {...fourth, tileType: undefined, color: 'blue'},
    ];

    expect(values(await createWrapper(playerView), 'greeneries')).deep.eq(['2', '0', '0', '1']);
  });

  it('has rows only for what is in the game', async () => {
    const rows = ['colony-count', 'influence-count', 'corruption-count', 'underground-token-count', 'negative-vp', 'escape', 'handicap'];
    const playerView = view({red: {handicap: 5}});
    const {gameOptions} = playerView.game;
    Object.assign(gameOptions.expansions, {colonies: true, underworld: true});
    gameOptions.escapeVelocity = {thresholdMinutes: 30, bonusSectionsPerAction: 2, penaltyPeriodMinutes: 1, penaltyVPPerPeriod: 1};
    const full = await createWrapper(playerView);
    expect(rows.filter((row) => !has(full, row))).is.empty;
    expect(leaders(full, 'handicap')).is.empty;

    const base = view();
    Object.assign(base.game.gameOptions.expansions, {colonies: false, underworld: false});
    base.game.gameOptions.escapeVelocity = undefined;
    base.game.turmoil = undefined;
    base.players.forEach((player) => player.handicap = undefined);
    const small = await createWrapper(base);
    expect(rows.filter((row) => has(small, row))).is.empty;
  });

  it('shows the resources and production of every player', async () => {
    const playerView = view({red: {plants: 9, plantProduction: 3, titaniumValue: 4}});
    playerView.players[3].protectedResources.plants = 'half';
    playerView.players[3].protectedProduction.plants = 'on';
    const wrapper = await createWrapper(playerView, 'resources');

    for (const type of ALL_RESOURCES) {
      expect(values(wrapper, type, 'amount')).deep.eq(playerView.players.map((player) => String(player[type])));
    }
    expect(values(wrapper, 'megacredits', 'production')).deep.eq(['+7', '+7', '−2', '+2']);
    expect(values(wrapper, 'plants', 'production')[3]).eq('+3');
    expect(values(wrapper, 'titanium', 'value')[3]).eq('4 M€');
    expect(values(wrapper, 'plants', 'protection').map((shield) => shield !== undefined)).deep.eq([false, false, false, true]);
    expect(values(wrapper, 'plants', 'production-protection').map((shield) => shield !== undefined)).deep.eq([false, false, false, true]);
  });

  it('shows tags, with what depends on them', async () => {
    const playerView = view({
      green: {
        tableau: [
          {name: CardName.EARTH_EMBASSY},
          {name: CardName.SPACE_STATION, discount: [{tag: Tag.SPACE, amount: 2}]},
          {name: CardName.IO_MINING_INDUSTRIES},
        ],
      },
    });
    const wrapper = await createWrapper(playerView, 'tags');

    expect(values(wrapper, 'building')).deep.eq(playerView.players.map(({tags}) => String(tags.building)));
    expect(values(wrapper, 'none')).deep.eq(['1', '0', '0', '1']);
    expect(values(wrapper, 'space', 'discount')[1]).eq('−2 M€');
    expect(values(wrapper, 'jovian', 'points')[1]).eq('1 VP');
    expect(wrapper.find('[data-test=earth] [data-test=substitution]').attributes('alt')).eq('Also counts: moon');
    expect(has(wrapper, 'city-count')).is.false;
    expect(has(wrapper, 'separator')).is.false;
  });

  it('shows the discounts that do not depend on one tag', async () => {
    const wrapper = await createWrapper(view({
      yellow: {cardDiscount: 1, tableau: [{name: CardName.CUTTING_EDGE_TECHNOLOGY}]},
      green: {cardDiscount: 0, tableau: [{name: CardName.EARTH_CATAPULT, discount: [{amount: 2}]}]},
      blue: {cardDiscount: 0, tableau: []},
    }), 'tags');

    expect(wrapper.find('[data-test=discounts-yellow]').text()).eq('You: −1 M€ (every card), −2 M€ (cards with requirements)');
    expect(wrapper.find('[data-test=discounts-green]').text()).eq('player4: −2 M€ (every card)');
    expect(has(wrapper, 'discounts-blue')).is.false;
  });

  it('shows the played cards of a rival first, and of anyone', async () => {
    const wrapper = await createWrapper(view({red: {
      discordId: '12/3',
      alliedParty: {partyName: PartyName.GREENS, agenda: {bonusId: 'gb01', policyId: 'gp01'}},
    }}), 'cards');
    const owner = () => wrapper.findComponent(PlayedCardList).props('player').color;
    expect(owner()).eq('green');
    expect(has(wrapper, 'discord')).is.false;
    expect(has(wrapper, 'allied-party')).is.false;

    await wrapper.find('[data-test=cards-red]').trigger('click');
    expect(owner()).eq('red');
    expect(wrapper.find('[data-test=cards-red]').attributes('aria-pressed')).eq('true');
    expect(wrapper.find('[data-test=discord]').attributes('href')).eq('https://discord.com/users/12%2F3');
    expect(wrapper.find('[data-test=allied-party]').text()).contains('Allied party: Greens · Policy: ');

    await wrapper.find('[data-test=cards-yellow]').trigger('click');
    expect(owner()).eq('yellow');
  });

  it('has the log', async () => {
    const wrapper = await createWrapper(view(), 'log');

    wrapper.findComponent(GameLogList).vm.$emit('spaceClicked', '16');

    expect(wrapper.emitted('spaceClicked')).deep.eq([['16']]);
  });

  it('has all images, and is translated to Polish', async () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest({...gameEnd, ...iconography, ...logMessages, ...turmoilTexts, ...agendas, ...ui});
    const log = vi.spyOn(console, 'log');
    const playerView = view({
      yellow: {cardDiscount: 1, tableau: [{name: CardName.CUTTING_EDGE_TECHNOLOGY}, {name: CardName.EARTH_EMBASSY}]},
      green: {
        discordId: '1',
        handicap: 5,
        tableau: [{name: CardName.ADHAI_HIGH_ORBIT_CONSTRUCTIONS, resources: 2}, {name: CardName.SPACE_STATION, discount: [{tag: Tag.SPACE, amount: 2}]}],
        alliedParty: {partyName: PartyName.GREENS, agenda: {bonusId: 'gb01', policyId: 'gp01'}},
      },
    });
    const {game} = playerView;
    Object.assign(game.gameOptions.expansions, {colonies: true, underworld: true});
    game.gameOptions.escapeVelocity = {thresholdMinutes: 30, bonusSectionsPerAction: 2, penaltyPeriodMinutes: 1, penaltyVPPerPeriod: 1};
    game.tags = Object.values(Tag);

    const wrapper = mount(PlayersPanel, {
      ...globalConfig,
      global: {...globalConfig.global, stubs: {PlayedCardList: true}},
      props: {playerView, log: new GameLogStore(playerView.id)},
    });
    const images: Array<string> = [];
    for (const button of wrapper.findAll('[data-test^=section-]')) {
      await button.trigger('click');
      images.push(...wrapper.findAll('img').map((image) => image.attributes('src') ?? ''));
    }

    expect(wrapper.findAll('[data-test^=section-]').map((button) => button.text())).deep.eq(['Wynik', 'Zasoby', 'Symbole', 'Zagrane', 'Dziennik']);
    await wrapper.find('[data-test=section-results]').trigger('click');
    expect(values(wrapper, 'points')).deep.eq(['21', 'ukryte', 'ukryte', 'ukryte']);
    expect(images.filter((image) => !existsSync(image))).is.empty;
    expect(log.mock.calls.map(([message]) => String(message)).filter((message) => message.includes('please translate'))).is.empty;
  });
});
