<template>
  <section class="desktop-turn" :class="{'desktop-turn--compact': compact}" :aria-label="$t('Turn')">
    <span class="desktop-turn-status" role="status" data-test="status">{{ status }}</span>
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
    <!-- Passing can't be taken back before the next generation, so it takes a second click. -->
    <button type="button"
      class="desktop-turn-button"
      :disabled="pass === undefined"
      :title="$t(pass === undefined ? passBlocked : 'Pass for this generation')"
      data-test="pass"
      @click="confirmPass">{{ $t(isConfirmingPass ? 'Are you sure?' : 'Pass') }}</button>
    <WarningsComponent v-if="isConfirmingPass && pass !== undefined" class="desktop-turn-warnings" :warnings="pass.warnings" data-test="pass-warnings" />
    <WarningsComponent v-if="undo !== undefined" class="desktop-turn-warnings" :warnings="undo.warnings" data-test="warnings" />
  </section>
</template>

<script setup lang="ts">
import {computed, ref, watch} from 'vue';
import {ActionBlocker} from '@/client/components/desktop/ActionBlocker';
import {ActionEntry, ActionMenu} from '@/client/components/desktop/ActionMenu';
import WarningsComponent from '@/client/components/WarningsComponent.vue';
import {$t, translateTextWithParams} from '@/client/directives/i18n';
import {CardName} from '@/common/cards/CardName';
import {InputResponse} from '@/common/inputs/InputResponse';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {PlayerViewModel} from '@/common/models/PlayerModel';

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
const pass = computed(() => menu.value?.get('pass'));

/** True after the first click on `Pass`. */
const isConfirmingPass = ref(false);

/** True during the extra actions of Head Start. Only those can't be passed. */
const isHeadStart = computed(() => menu.value !== undefined && menu.value.get('pass') === undefined);

/**
 * Why no action can be taken. `undefined` while the action menu is open.
 *
 * Provisional: Q4. The server can't undo or end the turn halfway through an action, so neither is possible then.
 */
const blocked = computed(() => ActionBlocker.reason(props.playerView));

/** What happens now, translated. */
const status = computed((): string => {
  const {waitingFor, thisPlayer} = props.playerView;
  if (menu.value !== undefined) {
    // The server doesn't count the actions of Head Start.
    return isHeadStart.value ?
      $t(CardName.HEAD_START) :
      translateTextWithParams('Action ${0}', [String(thisPlayer.actionsTakenThisRound + 1)]);
  }
  if (waitingFor !== undefined && !waitingFor.optional) {
    return $t(waitingFor.type === 'space' ? 'Choose a space on the map' : 'Decision needed');
  }
  const rival = ActionBlocker.activeRival(props.playerView);
  if (rival === undefined) {
    return $t('Waiting for other players');
  }
  // Markdown is the kind of data that is not translated. A name could match a translated word.
  return $t({message: '${0} is playing', data: [{type: LogMessageDataType.MARKDOWN, value: rival.name}]});
});

/** Why the last action can't be undone. */
const undoBlocked = computed((): string => {
  if (blocked.value !== undefined) {
    return blocked.value;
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
  if (blocked.value !== undefined) {
    return blocked.value;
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

/** Why the player can't pass. */
const passBlocked = computed((): string => blocked.value ?? 'Not available during Head Start');

function confirmPass() {
  if (isConfirmingPass.value) {
    isConfirmingPass.value = false;
    choose(pass.value);
  } else {
    isConfirmingPass.value = true;
  }
}

// The server gives every prompt its own `requestId`, so a confirmation doesn't carry over to another menu.
watch(() => props.playerView.requestId, () => {
  isConfirmingPass.value = false;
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
