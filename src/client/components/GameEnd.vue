<template>
  <div id="game-end" class="game-end-container" :class="{'game-end-container--terraformed': game.isTerraformed, 'game-end-container--phone': isPhone}">
    <section class="game-end-summary">
      <div class="game-end-panel game-end-result">
        <div class="game-end-ranking">
          <p class="game-end-lead"><HomeLink>{{ constants.APP_NAME }} - Game finished!</HomeLink></p>
          <h1 data-test="title">{{ title }}</h1>
          <p class="game-end-lead" data-test="subtitle">{{ subtitle }}</p>
          <div class="game-end-scroll">
            <table class="game-end-table" data-test="ranking">
              <thead>
                <tr>
                  <th scope="col" :aria-label="$t('Player')"></th>
                  <th v-for="{key, label, hint, icon, path} in scoreColumns" :key="key" scope="col" :title="$t(hint ?? label)">
                    <svg v-if="path !== undefined" class="game-end-icon" viewBox="0 0 24 24" aria-hidden="true"><path :d="path" /></svg>
                    <img v-else class="game-end-icon" :src="icon" alt="">
                    <span class="game-end-label">{{ $t(label) }}</span>
                  </th>
                  <th scope="col" class="game-end-total">{{ $t('Total') }}</th>
                  <th v-for="{key, label, hint, icon, path} in extraColumns" :key="key" scope="col" :title="$t(hint ?? label)">
                    <svg v-if="path !== undefined" class="game-end-icon" viewBox="0 0 24 24" aria-hidden="true"><path :d="path" /></svg>
                    <img v-else class="game-end-icon" :src="icon" alt="">
                    <span class="game-end-label">{{ $t(label) }}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="p in playersInPlace" :key="p.color" :class="{'game-end-winner': !isSoloGame && winners.includes(p)}" data-test="player">
                  <th scope="row">
                    <span class="game-end-player">
                      <PlayerShape :color="p.color" />
                      <a :href="'player?id='+p.id+'&noredirect'">{{ p.name }}</a>
                    </span>
                    <span v-if="!isPhone" class="game-end-corporation">
                      <span v-for="(corporationName, index) in getCorporationName(p)" :key="index" v-i18n>{{ corporationName }}</span>
                    </span>
                  </th>
                  <td v-for="{key, valueOf} in scoreColumns" :key="key" :data-test="key">{{ valueOf(p) }}</td>
                  <td class="game-end-total" data-test="total">{{ p.victoryPointsBreakdown.total }}</td>
                  <td v-for="{key, valueOf} in extraColumns" :key="key" class="game-end-other" :data-test="key">{{ valueOf(p) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div class="game-end-aside">
          <div v-if="isSoloGame && game.isSoloModeWin" class="game-end-notice" data-test="solo-win">
            <img src="assets/solo_win.png" alt="">
            <p v-i18n>But it isn't the reason to stop making Mars better.</p>
            <ul>
              <li v-i18n>Try to win with expansions enabled</li>
              <li v-i18n>Try to win before the last generation</li>
              <li><span v-i18n>Can you get</span> {{ participant.players[0].victoryPointsBreakdown.total + 10 }}<span v-i18n>+ Victory Points?</span></li>
            </ul>
          </div>
          <div v-else-if="isSoloGame" class="game-end-notice" data-test="solo-loss">
            <p v-i18n>Next time you will get more luck!</p>
            <p v-i18n>Also, take into account these small hints to win:</p>
            <ul v-i18n>
              <li>Concentrate more on Global parameters, not on Victory Points</li>
              <li>Don't be greedy with card selection</li>
              <li>Try to increase heat production, not Megacredits</li>
              <li>Try starting with the Beginner corporation</li>
            </ul>
          </div>
          <template v-else-if="goals.length > 0">
            <h2>{{ $t('Milestones and awards') }}</h2>
            <ul class="game-end-goals">
              <li v-for="goal in goals" :key="goal.text" data-test="goal">
                {{ goal.text }}
                <span v-for="p in goal.players" :key="p.color" class="game-end-player">
                  <PlayerShape :color="p.color" />
                  {{ p.name }}
                </span>
              </li>
            </ul>
          </template>
          <a class="game-end-link game-end-link--main" href="new-game">{{ $t('Play again') }}</a>
          <button type="button" class="game-end-link" data-test="to-board" @click="showBoard">{{ $t('See the board') }}</button>
          <a class="game-end-link" href=".">{{ $t('Go to main page') }}</a>
        </div>
      </div>
    </section>

    <section class="game-end-panel">
      <h2 v-i18n>Victory points details</h2>
      <VictoryPointChart
        :datasets="vpDataset"
        :generation="game.generation"
        :animation="true"
        :id="'victory-point-chart'"
      />
      <div class="game-end-details">
        <section v-for="p in playersInPlace" :key="p.color" class="game-end-details-player" data-test="details">
          <h3 class="game-end-player">
            <PlayerShape :color="p.color" />
            <a :href="'player?id='+p.id+'&noredirect'">{{ p.name }}</a>
          </h3>
          <!-- What the ranking has no room for on a phone. -->
          <template v-if="isPhone">
            <div class="game-end-corporation">
              <span v-for="(corporationName, index) in getCorporationName(p)" :key="index" v-i18n>{{ corporationName }}</span>
            </div>
            <dl data-test="other">
              <div v-for="{key, label, hint, valueOf} in otherColumns" :key="key">
                <dt>{{ $t(hint ?? label) }}</dt>
                <dd>{{ valueOf(p) }}</dd>
              </div>
            </dl>
          </template>
          <dl v-for="(group, index) in detailsOf(p)" :key="index">
            <div v-for="{points, text} in group" :key="text">
              <dt>{{ text }}</dt>
              <dd>{{ points }}</dd>
            </div>
          </dl>
        </section>
      </div>
    </section>

    <section class="game-end-panel">
      <h2 v-i18n>Global Parameter Contributions</h2>
      <div class="game-end-parameters">
        <div class="game-end-scroll">
          <table class="game-end-table" data-test="contributions">
            <thead>
              <tr>
                <th scope="col" :aria-label="$t('Player')"></th>
                <th v-for="{key, label, icon} in contributionColumns" :key="key" scope="col">
                  <img class="game-end-icon" :src="icon" alt="">
                  <span class="game-end-label">{{ $t(label) }}</span>
                </th>
                <th scope="col" class="game-end-total">{{ $t('Total') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="data in playerContributionsData" :key="data.color">
                <th scope="row">
                  <span class="game-end-player">
                    <PlayerShape :color="data.color" />
                    {{ data.player }}
                  </span>
                </th>
                <td v-for="{key} in contributionColumns" :key="key" :data-test="key">{{ data[key] }}</td>
                <td class="game-end-total">{{ data.total }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <VictoryPointChart
          :datasets="globalsDataset"
          :generation="game.generation"
          :animation="true"
          :id="'global-parameter-chart'"
          :yAxisLabel="'% completed'"
        />
      </div>
    </section>

    <section ref="board" class="game-end-panel">
      <h2 v-i18n>Final situation on the board</h2>
      <div class="game-end-board">
        <div class="game-end-maps">
          <div class="game-end-parameter-bar">
            <ParameterBar :game="game" />
          </div>
          <GameBoardView
            :game="game"
            :tileView="tilesHidden ? 'hide' : 'show'"
            :players="participant.players"
            :boardsOnly="true">
            <template #mars>
              <MarsMap v-model:tilesHidden="tilesHidden" class="game-end-map" :game="game" :zoomable="isPhone" />
            </template>
          </GameBoardView>
        </div>
        <div class="game-end-log">
          <h3>{{ $t('Log') }}</h3>
          <div class="game-end-log-list">
            <GameLogList :playerView="participant" :log="log" />
          </div>
          <a class="game-end-link" :href="downloadLogUrl" target="_blank" v-i18n>Download game log</a>
        </div>
      </div>
    </section>
  </div>
</template>

<script lang="ts">
import {defineComponent} from 'vue';
import * as constants from '@/common/constants';
import {setDocumentTitle} from '@/client/utils/documentTitle';
import {setFaviconStatus} from '@/client/utils/favicon';
import {getPreferences} from '@/client/utils/PreferencesManager';
import {paths} from '@/common/app/paths';
import {GameModel} from '@/common/models/GameModel';
import {PublicPlayerModel, ViewModel} from '@/common/models/PlayerModel';
import GameBoardView from '@/client/components/GameBoardView.vue';
import HomeLink from '@/client/components/common/HomeLink.vue';
import GameLogList from '@/client/components/desktop/GameLogList.vue';
import {GameLogStore} from '@/client/components/desktop/GameLogStore';
import {GoalSummary} from '@/client/components/desktop/GoalSummary';
import MarsMap from '@/client/components/desktop/MarsMap.vue';
import ParameterBar from '@/client/components/desktop/ParameterBar.vue';
import PlayerShape from '@/client/components/desktop/PlayerShape.vue';
import {useScreenLayout} from '@/client/components/desktop/ScreenLayout';
import VictoryPointChart, {DataSet} from '@/client/components/gameend/VictoryPointChart.vue';
import {Timer} from '@/common/Timer';
import {Color} from '@/common/Color';
import {CardType} from '@/common/cards/CardType';
import {getCard} from '@/client/cards/ClientCardManifest';
import {GlobalParameter} from '@/common/GlobalParameter';
import {getGlobalParameterMaximums} from '@/common/boards/GlobalParameterMaximums';
import {$t, translateTextWithParams, translateMessage} from '@/client/directives/i18n';
import {Message} from '@/common/logs/Message';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {MADetail} from '@/common/game/VictoryPointsBreakdown';
import {AwardName} from '@/common/ma/AwardName';

/** `message` with `values` that are not translated. The name of a player could match a word that is. */
function withValues(message: string, ...values: ReadonlyArray<string>): Message {
  return {message, data: values.map((value) => ({type: LogMessageDataType.MARKDOWN, value}))};
}

/** A column of the ranking. The texts are in English. */
type Column = {
  key: string,
  label: string,
  /** The tooltip. Without it, `label` is. */
  hint?: string,
  /** The image. */
  icon?: string,
  /** The outline of a symbol, instead of an image. */
  path?: string,
  valueOf: (player: PublicPlayerModel) => number | string,
};

type Contributions = Record<'temp' | 'oxygen' | 'oceans' | 'venus' | 'moonHabitat' | 'moonMining' | 'moonLogistic', number>;

/** A milestone or award, and who gets points for it. An award can have several winners. */
type Goal = {
  /** Translated. */
  text: string,
  players: ReadonlyArray<{color: Color, name: string}>,
};

const FLAG = 'M5 22V3h13l-3 5 3 5H5';
const CLOCK = 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0zM12 6v6l4 3';
const MEDAL = 'M5.5 9a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0zM8 14l-2 9 6-3 6 3-2-9';

export default defineComponent({
  name: 'GameEnd',
  setup() {
    const {isPhone} = useScreenLayout();
    return {isPhone};
  },
  props: {
    participant: {
      type: Object as () => ViewModel,
      required: true,
    },
  },
  computed: {
    game(): GameModel {
      return this.participant.game;
    },
    log(): GameLogStore {
      return new GameLogStore(this.participant.id);
    },
    downloadLogUrl() {
      return `${paths.END_GAME_LOG}?id=${this.participant.id}`;
    },
    playersInPlace(): Array<PublicPlayerModel> {
      const sorted = this.participant.players.toSorted(function(a:PublicPlayerModel, b:PublicPlayerModel) {
        if (a.victoryPointsBreakdown.total < b.victoryPointsBreakdown.total) {
          return -1;
        }
        if (a.victoryPointsBreakdown.total > b.victoryPointsBreakdown.total) {
          return 1;
        }
        if (a.megacredits < b.megacredits) {
          return -1;
        }
        if (a.megacredits > b.megacredits) {
          return 1;
        }
        return 0;
      });
      return sorted.reverse();
    },
    winners() {
      const sortedPlayers = this.playersInPlace;
      const firstWinner = sortedPlayers[0];
      const winners: PublicPlayerModel[] = [firstWinner];
      for (let i = 1; i < sortedPlayers.length; i++) {
        if (sortedPlayers[i].victoryPointsBreakdown.total === firstWinner.victoryPointsBreakdown.total &&
                    sortedPlayers[i].megacredits === firstWinner.megacredits) {
          winners.push(sortedPlayers[i]);
        }
      }
      return winners;
    },
    isSoloGame(): boolean {
      return this.participant.players.length === 1;
    },
    /** Who won, translated. */
    title(): string {
      if (this.isSoloGame) {
        return $t(this.game.isSoloModeWin ? 'You win!' : 'Sorry, you lose.');
      }
      const points = String(this.winners[0].victoryPointsBreakdown.total);
      if (this.winners.length > 1) {
        return $t(withValues('${0} win with a score of ${1}', this.winners.map(({name}) => name).join(', '), points));
      }
      return this.winners[0].color === this.participant.thisPlayer?.color ?
        $t(withValues('You win with a score of ${0}', points)) :
        $t(withValues('${0} wins with a score of ${1}', this.winners[0].name, points));
    },
    /** By how much, and after how many generations, translated. */
    subtitle(): string {
      const generations = $t(withValues(
        this.game.isTerraformed ? 'The planet is ready after ${0} generations.' : 'The game ended after ${0} generations.',
        String(this.game.generation)));
      if (this.isSoloGame || this.winners.length > 1) {
        return generations;
      }
      const [first, second] = this.playersInPlace.map((player) => player.victoryPointsBreakdown.total);
      const lead = first === second ?
        $t('The points are equal, so the M€ decide.') :
        $t(withValues('Lead over the second place: ${0} VP.', String(first - second)));
      return `${lead} ${generations}`;
    },
    scoreColumns(): ReadonlyArray<Column> {
      const {moon, pathfinders, gameOptions} = this.game;
      return [
        {key: 'tr', label: 'TR', icon: 'assets/resources/tr.png', valueOf: (p) => p.victoryPointsBreakdown.terraformRating},
        {key: 'greenery', label: 'Greenery', icon: 'assets/tiles/greenery_no_O2.png', valueOf: (p) => p.victoryPointsBreakdown.greenery},
        {key: 'city', label: 'Cities', icon: 'assets/tiles/city.png', valueOf: (p) => p.victoryPointsBreakdown.city},
        ...(moon === undefined ? [] : [
          {key: 'moon-roads', label: 'L. Logistic', icon: 'assets/moon/roadtile.png', valueOf: (p: PublicPlayerModel) => p.victoryPointsBreakdown.moonRoads},
          {key: 'moon-habitats', label: 'L. Habitat', icon: 'assets/moon/habitattile.png', valueOf: (p: PublicPlayerModel) => p.victoryPointsBreakdown.moonHabitats},
          {key: 'moon-mines', label: 'L. Mining', icon: 'assets/moon/minetile.png', valueOf: (p: PublicPlayerModel) => p.victoryPointsBreakdown.moonMines},
        ]),
        ...(pathfinders === undefined ? [] : [
          {key: 'tracks', label: 'Pathfinders', icon: 'assets/expansion_icons/expansion_icon_pathfinders.png', valueOf: (p: PublicPlayerModel) => p.victoryPointsBreakdown.planetaryTracks},
        ]),
        {key: 'cards', label: 'Cards', icon: 'assets/resources/card.png', valueOf: (p) => p.victoryPointsBreakdown.victoryPoints},
        {key: 'milestones', label: 'Milestones', hint: 'Milestones points', path: FLAG, valueOf: (p) => p.victoryPointsBreakdown.milestones},
        {key: 'awards', label: 'Awards', hint: 'Awards points', path: MEDAL, valueOf: (p) => p.victoryPointsBreakdown.awards},
        ...(gameOptions.escapeVelocity ? [{
          key: 'escape',
          label: 'Penalty',
          hint: 'Escape Velocity penalty',
          icon: 'assets/expansion_icons/expansion_icon_escapeVelocity.png',
          valueOf: (p: PublicPlayerModel) => p.victoryPointsBreakdown.escapeVelocity,
        }] : []),
      ];
    },
    /** The columns that don't count towards the score. */
    otherColumns(): ReadonlyArray<Column> {
      return [
        {key: 'megacredits', label: 'M€', icon: 'assets/resources/megacredit.png', valueOf: (p) => p.megacredits},
        ...(this.game.gameOptions.showTimers ? [
          {key: 'time', label: 'Time', path: CLOCK, valueOf: (p: PublicPlayerModel) => this.getTimer(p)},
        ] : []),
        {key: 'actions', label: 'Actions', hint: 'Actions taken this game', icon: 'assets/sidebar/preferences_actions.png', valueOf: (p) => p.actionsTakenThisGame},
      ];
    },
    /** The `otherColumns` of the ranking. A phone has no room for them, so there they are in the details of each player. */
    extraColumns(): ReadonlyArray<Column> {
      return this.isPhone ? [] : this.otherColumns;
    },
    goals(): ReadonlyArray<Goal> {
      const {players} = this.participant;
      const {milestones, awards} = this.game;
      return [
        ...milestones.flatMap(({name, color}) => {
          const owners = players.filter((player) => player.color === color);
          return owners.length === 0 ? [] : [{text: $t(GoalSummary.milestoneTitle(name)), players: owners}];
        }),
        ...awards.flatMap(({name}) => {
          // The arguments are the place, the award, and who funded it.
          const winners = players.filter((player) => player.victoryPointsBreakdown.detailsAwards
            .some(({messageArgs}) => messageArgs?.[0] === '1st' && messageArgs[1] === name));
          return winners.length === 0 ? [] : [{text: translateTextWithParams('Award: ${0}', [name]), players: winners}];
        }),
      ];
    },
    contributionColumns(): ReadonlyArray<{key: keyof Contributions, label: string, icon: string}> {
      const {venus, moon} = this.game.gameOptions.expansions;
      return [
        {key: 'temp', label: 'Temperature', icon: 'assets/global-parameters/temperature.png'},
        {key: 'oxygen', label: 'Oxygen', icon: 'assets/global-parameters/oxygen.png'},
        {key: 'oceans', label: 'Oceans', icon: 'assets/tiles/ocean.png'},
        ...(venus ? [{key: 'venus', label: 'Venus', icon: 'assets/global-parameters/venus.png'} as const] : []),
        ...(moon ? [
          {key: 'moonHabitat', label: 'L. Habitat', icon: 'assets/moon/habitattile.png'},
          {key: 'moonMining', label: 'L. Mining', icon: 'assets/moon/minetile.png'},
          {key: 'moonLogistic', label: 'L. Logistic', icon: 'assets/moon/roadtile.png'},
        ] as const : []),
      ];
    },
    vpDataset(): ReadonlyArray<DataSet> {
      return this.participant.players.map((player) => {
        return {
          label: player.name,
          data: player.victoryPointsByGeneration,
          color: player.color,
        };
      });
    },
    globalsDataset(): ReadonlyArray<DataSet> {
      const dataset: Array<DataSet> = [];

      const gpg = this.game.globalsPerGeneration;
      function getValues(param: GlobalParameter, min: number, max: number): ReadonlyArray<number> {
        return gpg.map((entry) => {
          const val = entry[param] ?? min;
          return 100 * (val - min) / (max - min);
        });
      }

      const max = getGlobalParameterMaximums(this.game.gameOptions.boardName);
      dataset.push({label: $t('Temperature'), color: 'red', data: getValues(GlobalParameter.TEMPERATURE, constants.MIN_TEMPERATURE, max.temperature)});
      dataset.push({label: $t('Oxygen'), color: 'green', data: getValues(GlobalParameter.OXYGEN, constants.MIN_OXYGEN_LEVEL, max.oxygen)});
      dataset.push({label: $t('Oceans'), color: 'blue', data: getValues(GlobalParameter.OCEANS, 0, max.oceans)});
      if (this.game.gameOptions.expansions.venus === true) {
        dataset.push({label: $t('Venus'), color: 'yellow', data: getValues(GlobalParameter.VENUS, constants.MIN_VENUS_SCALE, max.venus)});
      }
      if (this.game.gameOptions.expansions.moon === true) {
        dataset.push({label: $t('L. Habitat'), color: 'orange', data: getValues(GlobalParameter.MOON_HABITAT_RATE, 0, 8)});
        dataset.push({label: $t('L. Mining'), color: 'pink', data: getValues(GlobalParameter.MOON_MINING_RATE, 0, 8)});
        dataset.push({label: $t('L. Logistic'), color: 'purple', data: getValues(GlobalParameter.MOON_LOGISTIC_RATE, 0, 8)});
      }
      return dataset;
    },
    playerContributionsData(): Array<Contributions & {player: string, color: Color, total: number}> {
      return this.participant.players.map((player) => {
        const steps = player.globalParameterSteps || {};
        const temp = steps[GlobalParameter.TEMPERATURE] || 0;
        const oxygen = steps[GlobalParameter.OXYGEN] || 0;
        const oceans = steps[GlobalParameter.OCEANS] || 0;
        const venus = steps[GlobalParameter.VENUS] || 0;
        const moonHabitat = steps[GlobalParameter.MOON_HABITAT_RATE] || 0;
        const moonMining = steps[GlobalParameter.MOON_MINING_RATE] || 0;
        const moonLogistic = steps[GlobalParameter.MOON_LOGISTIC_RATE] || 0;

        return {
          player: player.name,
          color: player.color,
          temp,
          oxygen,
          oceans,
          venus,
          moonHabitat,
          moonMining,
          moonLogistic: moonLogistic,
          total: temp + oxygen + oceans + venus + moonHabitat + moonMining + moonLogistic,
        };
      });
    },
    constants(): typeof constants {
      return constants;
    },
  },
  data(): {tilesHidden: boolean} {
    return {
      /** True while the boards show the bonuses under the tiles. */
      tilesHidden: false,
    };
  },
  components: {
    GameBoardView,
    GameLogList,
    HomeLink,
    MarsMap,
    ParameterBar,
    PlayerShape,
    VictoryPointChart,
  },
  mounted() {
    setDocumentTitle('🏁 | ' + this.game.name);
    if (getPreferences().experimental_ui) {
      setFaviconStatus('ended');
    }
    this.log.update(this.game.generation);
  },
  methods: {
    showBoard(): void {
      (this.$refs.board as HTMLElement).scrollIntoView();
    },
    /** Where the points come from: cards, milestones, awards and planetary tracks. The texts are translated. */
    detailsOf({victoryPointsBreakdown}: PublicPlayerModel): ReadonlyArray<ReadonlyArray<{points: number, text: string}>> {
      const {detailsCards, detailsMilestones, detailsAwards, detailsPlanetaryTracks} = victoryPointsBreakdown;
      return [
        detailsCards.map(({cardName, victoryPoint}) => ({points: victoryPoint, text: $t(cardName)})),
        detailsMilestones.map((detail) => ({points: detail.victoryPoint, text: this.translateMilestoneDetails(detail)})),
        detailsAwards.map((detail) => ({points: detail.victoryPoint, text: this.translateAwardDetails(detail)})),
        detailsPlanetaryTracks.map(({tag, points}) => ({points, text: $t(`Most tags on the ${tag} track`)})),
      ].filter((group) => group.length > 0);
    },
    getTimer(p: PublicPlayerModel): string {
      return Timer.toString(p.timer);
    },
    getCorporationName(p: PublicPlayerModel): string[] {
      const cards = p.tableau;
      const corporationCards = cards
        .filter((card) => getCard(card.name)?.type === CardType.CORPORATION)
        .map((card) => card.name);
      return corporationCards.length === 0 ? [''] : corporationCards;
    },
    translateMilestoneDetails(data: MADetail): string {
      const args = (data.messageArgs || []).map($t);
      return translateTextWithParams(data.message, args);
    },
    translateAwardDetails(data: MADetail): string {
      if ( ! data.messageArgs || data.messageArgs.length < 3) {
        console.error( // data.message: ${0} place for ${1} award (funded by ${2})
          `Award detail has not enough data.
          It must contain at least 3 arguments:
          1) a Player's place in the race for the award
          2) translatable Award name
          3) not translatable Player name
          `,
        );
        return this.translateMilestoneDetails(data);
      }
      const message: Message = {
        message: data.message,
        data: [
          {
            type: LogMessageDataType.STRING,
            value: data.messageArgs[0],
          },
          {
            type: LogMessageDataType.AWARD,
            value: data.messageArgs[1] as AwardName,
          },
          {
            type: LogMessageDataType.PLAYER,
            value: data.messageArgs[2] as Color,
          },
        ],
      };
      return translateMessage(message);
    },
  },
});

</script>
