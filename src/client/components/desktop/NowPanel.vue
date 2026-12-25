<template>
  <div class="desktop-now">
    <p v-if="menu !== undefined" class="desktop-lead" data-test="lead">
      {{ $t(moves.length > 0 ? 'The main moves in this turn.' : 'Nothing stands out now. All your actions are in the Actions panel.') }}
    </p>
    <p v-if="playerView.thisPlayer === undefined" class="desktop-lead" data-test="spectating">{{ $t('You are watching this game. Only the players can act.') }}</p>
    <div v-for="row in rows" :key="row.key" class="desktop-item desktop-row" :data-test="row.key">
      <img :class="row.isGoal ? 'desktop-now-goal' : 'desktop-row-icon'" :src="row.icon" alt="">
      <div class="desktop-row-text">
        <h3 class="desktop-row-title">{{ row.title }}</h3>
        <div v-for="text in row.texts" :key="text" data-test="text">{{ text }}</div>
        <WarningsComponent v-if="row.warnings !== undefined && row.warnings.length > 0" :warnings="row.warnings" data-test="warnings" />
      </div>
      <button type="button"
        class="desktop-row-button"
        :aria-label="`${row.title}: ${row.label}`"
        data-test="button"
        @click="row.choose">{{ row.label }}</button>
    </div>
    <div v-if="rivalMove !== undefined" class="desktop-item desktop-row" data-test="rival">
      <PlayerShape class="desktop-row-icon" :color="rivalMove.color" />
      <div class="desktop-row-text">
        <h3 class="desktop-row-title">{{ lastMoveTitle }}</h3>
        <ul class="desktop-now-move">
          <LogMessageComponent :message="rivalMove.message" :viewModel="playerView" @spaceClicked="emit('spaceClicked', $event)" />
        </ul>
      </div>
      <button type="button"
        class="desktop-row-button"
        :aria-label="`${lastMoveTitle}: ${$t('Log')}`"
        data-test="button"
        @click="emit('open', 'players', 'log')">{{ $t('Log') }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {DesktopView, isPlayerView} from '@/client/components/desktop/DesktopView';
import WarningsComponent from '@/client/components/WarningsComponent.vue';
import {ActionMenu} from '@/client/components/desktop/ActionMenu';
import {GameLogStore} from '@/client/components/desktop/GameLogStore';
import {GoalSummary} from '@/client/components/desktop/GoalSummary';
import {PanelStart, PanelTab} from '@/client/components/desktop/PanelTab';
import {PlayableCards} from '@/client/components/desktop/PlayableCards';
import PlayerShape from '@/client/components/desktop/PlayerShape.vue';
import LogMessageComponent from '@/client/components/logpanel/LogMessageComponent.vue';
import {$t, translateTextWithParams} from '@/client/directives/i18n';
import {getGlobalEventOrThrow} from '@/client/turmoil/ClientGlobalEventManifest';
import {Warning} from '@/common/cards/Warning';
import {Color} from '@/common/Color';
import {MILESTONE_COST} from '@/common/constants';
import {InputResponse} from '@/common/inputs/InputResponse';
import {LogMessage} from '@/common/logs/LogMessage';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {MilestoneName} from '@/common/ma/MilestoneName';
import {SpaceId} from '@/common/Types';

type Row = {
  key: 'heat' | 'greenery' | 'cards' | 'card-actions' | 'trade' | 'event' | MilestoneName,
  icon: string,
  /** True when the image is as wide as those of the milestones. */
  isGoal?: boolean,
  /** Translated. */
  title: string,
  /** Translated. */
  texts: ReadonlyArray<string>,
  warnings?: ReadonlyArray<Warning>,
  /** The text on the button, translated. */
  label: string,
  choose: () => void,
};

/**
 * The start of the messages about what a player chose to do, in English.
 *
 * Other messages are about the results, some of which are caused by another player.
 */
const MOVE = /^\$\{0\} (played|used|claimed|funded|passed|sold|sent|took the first action|spent .* to trade with)\b/;

const props = defineProps<{
  playerView: DesktopView;
  log: GameLogStore;
}>();

const emit = defineEmits<{
  /** The answer to the action menu. */
  respond: [response: InputResponse];
  /** The player wants to see more in another tab. */
  open: [tab: PanelTab, start?: PanelStart];
  /** The player wants to see a space that the log mentions. */
  spaceClicked: [spaceId: SpaceId];
}>();

const menu = computed(() => ActionMenu.from(props.playerView.waitingFor));

const rows = computed(() => [...moves.value, ...eventRows.value]);

/** What this player can do. Apart from the milestones, only what the server offers now. */
const moves = computed((): ReadonlyArray<Row> => [
  ...heatRows.value,
  ...greeneryRows.value,
  ...milestoneRows.value,
  ...cardRows.value,
  ...cardActionRows.value,
  ...tradeRows.value,
]);

const heatRows = computed((): ReadonlyArray<Row> => {
  const entry = menu.value?.get('convertHeat');
  return entry === undefined ? [] : [{
    key: 'heat',
    icon: 'assets/resources/heat.png',
    title: $t('Heat the planet'),
    // The title says how much heat it costs.
    texts: [$t(entry.input.title), $t('Temperature +2°C, TR +1')],
    warnings: entry.warnings,
    label: $t('Heat up'),
    choose: () => emit('respond', entry.respond({type: 'option'})),
  }];
});

const greeneryRows = computed((): ReadonlyArray<Row> => {
  const entry = menu.value?.get('convertPlants');
  return entry === undefined ? [] : [{
    key: 'greenery',
    icon: 'assets/tiles/greenery.png',
    title: $t('Plant a greenery'),
    texts: [$t(entry.input.title), $t('Oxygen +1%, TR +1')],
    label: $t('Choose a space'),
    // The choice can be cancelled there.
    choose: () => emit('open', 'actions', 'greenery'),
  }];
});

const milestoneRows = computed((): ReadonlyArray<Row> => GoalSummary.claimable(props.playerView).map(({name}) => ({
  key: name,
  icon: GoalSummary.image(name, props.playerView.game),
  isGoal: true,
  title: translateTextWithParams('Milestone: ${0}', [GoalSummary.milestoneTitle(name)]),
  // The server never sends the price, and some cards change it.
  texts: [$t('Requirement met'), translateTextWithParams('Base price: ${0} M€', [String(MILESTONE_COST)])],
  label: $t('See'),
  choose: () => emit('open', 'goals'),
})));

const cardRows = computed((): ReadonlyArray<Row> => {
  if (!isPlayerView(props.playerView)) {
    return [];
  }
  const {cardsInHand} = props.playerView;
  const playableCards = new PlayableCards(props.playerView);
  const count = cardsInHand.filter((card) => playableCards.has(card) === true).length;
  return count === 0 ? [] : [{
    key: 'cards',
    icon: 'assets/resources/card.png',
    title: $t('Cards to play'),
    texts: [translateTextWithParams('${0} of ${1} in hand', [String(count), String(cardsInHand.length)])],
    label: $t('See'),
    choose: () => emit('open', 'cards'),
  }];
});

const cardActionRows = computed((): ReadonlyArray<Row> => {
  const cards = menu.value?.get('cardAction')?.input.cards ?? [];
  const count = cards.filter((card) => !card.isDisabled).length;
  return count === 0 ? [] : [{
    key: 'card-actions',
    icon: 'assets/sidebar/preferences_actions.png',
    title: $t('Card actions'),
    texts: [translateTextWithParams('Unused: ${0}', [String(count)])],
    label: $t('See'),
    choose: () => emit('open', 'actions', 'cardActions'),
  }];
});

const tradeRows = computed((): ReadonlyArray<Row> => {
  const entry = menu.value?.get('trade');
  return entry === undefined ? [] : [{
    key: 'trade',
    icon: 'assets/tiles/trade.png',
    title: $t('Trade ship'),
    // The ways to pay for it.
    texts: entry.input.options.flatMap((input) => input.type === 'or' ? input.options.map(({title}) => $t(title)) : []),
    label: $t('See'),
    choose: () => emit('open', 'colonies'),
  }];
});

/** The global event at the end of this generation. There is none in the first ones. */
const eventRows = computed((): ReadonlyArray<Row> => {
  const name = props.playerView.game.turmoil?.current;
  return name === undefined ? [] : [{
    key: 'event',
    icon: 'assets/parties/globalEvent.png',
    title: translateTextWithParams('Next event: ${0}', [name]),
    texts: [translateTextWithParams('After this generation: ${0}', [getGlobalEventOrThrow(name).description])],
    label: $t('See'),
    choose: () => emit('open', 'politics'),
  }];
});

const lastMoveTitle = computed(() => $t(props.playerView.thisPlayer === undefined ? 'Last move' : 'Rival\'s last move'));

/** The last thing a rival chose to do in this generation. For a spectator, any player. `undefined` before that, and until the log arrives. */
const rivalMove = computed((): {color: Color, message: LogMessage} | undefined => {
  const {game, thisPlayer} = props.playerView;
  for (const message of props.log.get(game.generation)?.toReversed() ?? []) {
    const author = message.data[0];
    if (author?.type === LogMessageDataType.PLAYER && author.value !== thisPlayer?.color && MOVE.test(message.message)) {
      return {color: author.value, message};
    }
  }
  return undefined;
});
</script>

<style scoped>
.desktop-now {
  display: flex;
  flex-direction: column;
  gap: .35rem;
}

.desktop-now-goal {
  flex: none;
  width: 5.2rem;
  height: 3.1rem;
  object-fit: contain;
}

.desktop-now-move {
  margin: 0;
  padding: 0;
  list-style: none;
}

.desktop-now-move > li {
  margin: 0;
  line-height: 1.7;
}
</style>
