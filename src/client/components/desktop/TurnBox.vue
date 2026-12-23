<template>
  <section class="desktop-turn" :class="{'desktop-turn--compact': compact}" :aria-label="$t('Turn')">
    <span class="desktop-turn-status" role="status" data-test="status">{{ state.status }}</span>
    <button v-if="playerView.game.gameOptions.undoOption"
      type="button"
      class="desktop-turn-button"
      :disabled="undo === undefined"
      :title="$t(undo === undefined ? undoBlocked : 'Undo last action')"
      data-test="undo"
      @click="choose(undo)">{{ $t('Undo') }}</button>
    <button type="button"
      class="desktop-turn-button desktop-turn-button--end"
      :disabled="endTurn === undefined"
      :title="endTurn === undefined ? $t(endTurnBlocked) : undefined"
      data-test="end-turn"
      @click="choose(endTurn)">{{ $t('End Turn') }}</button>
    <WarningsComponent v-if="undo !== undefined" class="desktop-turn-warnings" :warnings="undo.warnings" data-test="warnings" />
  </section>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {ActionEntry, ActionMenu} from '@/client/components/desktop/ActionMenu';
import {ActionLabeler} from '@/client/components/overview/ActionLabeler';
import WarningsComponent from '@/client/components/WarningsComponent.vue';
import {$t, translateTextWithParams} from '@/client/directives/i18n';
import {CardName} from '@/common/cards/CardName';
import {InputResponse} from '@/common/inputs/InputResponse';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {PlayerViewModel} from '@/common/models/PlayerModel';

type State = {
  /** What happens now, translated. */
  status: string,
  /** Why no action can be taken, in English. `undefined` while the action menu is open. */
  blocked?: string,
};

const props = defineProps<{
  playerView: PlayerViewModel;
  /** True to lie flat next to a folded hand. */
  compact: boolean;
}>();

const emit = defineEmits<{
  /** The answer to the action menu. */
  respond: [response: InputResponse];
}>();

const menu = computed(() => ActionMenu.from(props.playerView.waitingFor));
const undo = computed(() => menu.value?.get('undo'));
const endTurn = computed(() => menu.value?.get('endTurn'));

/** True during the extra actions of Head Start. Only those can't be passed. */
const isHeadStart = computed(() => menu.value !== undefined && menu.value.get('pass') === undefined);

const state = computed((): State => {
  const {waitingFor, thisPlayer, players} = props.playerView;
  if (menu.value !== undefined) {
    // The server doesn't count the actions of Head Start.
    return {status: isHeadStart.value ?
      $t(CardName.HEAD_START) :
      translateTextWithParams('Action ${0}', [String(thisPlayer.actionsTakenThisRound + 1)])};
  }
  if (waitingFor !== undefined && !waitingFor.optional) {
    // Provisional: Q4. The server can't undo or end the turn halfway through an action, so neither is possible here.
    return waitingFor.type === 'space' ?
      {status: $t('Choose a space on the map'), blocked: 'Choose a space on the map first'} :
      {status: $t('Decision needed'), blocked: 'Make the current decision first'};
  }
  const active = players.find((player) => ActionLabeler.label(player, props.playerView) === 'active');
  if (active === undefined || active.color === thisPlayer.color) {
    return {status: $t('Waiting for other players'), blocked: 'Waiting for other players'};
  }
  return {
    // Markdown is the kind of data that is not translated. A name could match a translated word.
    status: $t({message: '${0} is playing', data: [{type: LogMessageDataType.MARKDOWN, value: active.name}]}),
    blocked: 'Not your turn',
  };
});

/** Why the last action can't be undone. */
const undoBlocked = computed((): string => {
  if (state.value.blocked !== undefined) {
    return state.value.blocked;
  }
  if (isHeadStart.value) {
    return 'Not available during Head Start';
  }
  return 'No action to undo in this turn';
});

/**
 * Why the turn can't be ended.
 *
 * Provisional: Q4. Before the first action, the player has to act or pass.
 */
const endTurnBlocked = computed((): string => {
  if (state.value.blocked !== undefined) {
    return state.value.blocked;
  }
  const {game, players} = props.playerView;
  if (isHeadStart.value) {
    return 'Not available during Head Start';
  }
  if (game.gameOptions.fastModeOption) {
    return 'Not available in fast mode';
  }
  // This player has not passed, because the menu is open.
  if (game.passedPlayers.length === players.length - 1) {
    return 'Everyone else has passed. Keep playing, or pass.';
  }
  return 'Take an action first, or pass';
});

function choose(entry: ActionEntry | undefined) {
  if (entry !== undefined) {
    emit('respond', entry.respond({type: 'option'}));
  }
}
</script>

<style scoped>
.desktop-turn {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: .45rem;
}

.desktop-turn-status {
  min-height: 1.2rem;
}

.desktop-turn-button {
  min-height: var(--tap);
  padding: 0 .8rem;
  border: 0;
  border-radius: var(--r-s);
  background: none;
  box-shadow: inset 0 0 0 1px var(--line);
  color: inherit;
  font: inherit;
  white-space: nowrap;
  cursor: pointer;
}

.desktop-turn-button:hover:enabled {
  background: var(--cell);
}

.desktop-turn-button--end {
  min-height: 3.1rem;
  font-size: 1.15rem;
}

.desktop-turn-button--end:enabled {
  background: var(--me);
  box-shadow: none;
  color: #2a0b08;
}

.desktop-turn-button--end:hover:enabled {
  background: var(--me);
  filter: brightness(1.1);
}

.desktop-turn-button:disabled {
  color: var(--mut);
  cursor: default;
}

.desktop-turn-warnings :deep(.card-warning) {
  padding: 0;
  color: var(--mut);
  font-size: var(--t-s);
}

.desktop-turn--compact {
  flex-flow: row wrap;
  align-content: center;
  align-items: center;
  width: 27rem;
}

.desktop-turn--compact .desktop-turn-status,
.desktop-turn--compact .desktop-turn-button--end {
  flex: 1;
}

.desktop-turn--compact .desktop-turn-warnings {
  width: 100%;
}
</style>
