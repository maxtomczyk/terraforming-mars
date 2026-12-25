<template>
  <section ref="root" class="desktop-detail" tabindex="-1" :aria-label="summary.name">
    <CardFacts :card="card" />

    <!-- The server gives every prompt its own `requestId`. A new one may come with other prices. -->
    <SelectProjectCardToPlay v-if="playCard !== undefined"
      :key="playerView.requestId"
      class="desktop-detail-payment"
      :playerView="playerView"
      :playerinput="playCard.input"
      :preselectedCard="card.name"
      :onsave="play"
      :showsave="true"
      :showtitle="false"
      data-test="payment" />
    <button v-else-if="blocked !== undefined" type="button" class="desktop-row-button desktop-detail-blocked" disabled data-test="blocked">{{ blocked }}</button>
  </section>
</template>

<script setup lang="ts">
import {computed, onMounted, ref} from 'vue';
import SelectProjectCardToPlay from '@/client/components/SelectProjectCardToPlay.vue';
import {ActionBlocker} from '@/client/components/desktop/ActionBlocker';
import {ActionMenu} from '@/client/components/desktop/ActionMenu';
import CardFacts from '@/client/components/desktop/CardFacts.vue';
import {CardSummary} from '@/client/components/desktop/CardSummary';
import {PlayableCards} from '@/client/components/desktop/PlayableCards';
import {$t} from '@/client/directives/i18n';
import {InputResponse, SelectProjectCardToPlayResponse} from '@/common/inputs/InputResponse';
import {CardModel} from '@/common/models/CardModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';

const props = defineProps<{
  playerView: PlayerViewModel;
  /** A card in the hand: a prelude, a CEO or a project. */
  card: CardModel;
}>();

const emit = defineEmits<{
  /** The answer to the action menu. */
  respond: [response: InputResponse];
}>();

const root = ref<HTMLElement>();

const summary = computed(() => new CardSummary(props.card));

/** The action that plays this card. `undefined` when it can't be played now. */
const playCard = computed(() => new PlayableCards(props.playerView).has(props.card) === true ?
  ActionMenu.from(props.playerView.waitingFor)?.get('playCard') :
  undefined);

/** Why a project can't be played, translated. Preludes and CEOs are played from their own prompt. */
const blocked = computed((): string | undefined => {
  if (playCard.value !== undefined || summary.value.kind !== undefined) {
    return undefined;
  }
  // Provisional: Q6. The server doesn't say why a card can't be played.
  return $t(ActionBlocker.reason(props.playerView) ?? 'Cannot be played');
});

function play(response: SelectProjectCardToPlayResponse) {
  if (playCard.value !== undefined) {
    emit('respond', playCard.value.respond(response));
  }
}

onMounted(() => {
  // The button that opened this from the list is gone, and the focus with it.
  if (document.activeElement === document.body) {
    root.value?.focus();
  }
});
</script>

<style scoped>
.desktop-detail {
  display: flex;
  flex-direction: column;
  gap: .6rem;
}

/* The panel scrolls, which would cut off an outline around the edge. */
.desktop-detail:focus-visible {
  outline-offset: -3px;
}

.desktop-detail-payment {
  margin: 0;
}

.desktop-detail-payment :deep(section) {
  max-width: none;
}

.desktop-detail-payment :deep(.card-warning) {
  padding: .2rem 0;
  color: var(--he);
  font-size: var(--t-s);
}

.desktop-detail-payment :deep(.payments-table) {
  width: 100%;
}

.desktop-detail-payment :deep(.payments-type) {
  display: flex;
  align-items: center;
  gap: .35rem;
  padding: .2rem 0;
}

.desktop-detail-payment :deep(.payments-type-icon) {
  flex: none;
  width: var(--i-row);
  height: var(--i-row);
  margin: 0;
  background-position: center;
  background-repeat: no-repeat;
}

.desktop-detail-payment :deep(.payments-input) {
  flex: none;
  width: 3.6rem;
  height: var(--tap);
  border-color: var(--line);
  background: var(--cell);
  color: inherit;
  font: inherit;
  font-size: var(--t-l);
}

/* The colours of `btn` are important everywhere. */
.desktop-detail-payment :deep(.btn) {
  min-width: var(--tap);
  height: var(--tap);
  margin: 0;
  border: 0;
  border-radius: var(--r-s);
  background: none !important;
  box-shadow: inset 0 0 0 1px var(--mut);
  color: inherit !important;
  font: inherit;
}

.desktop-detail-payment :deep(.payments-unit-subtotal),
.desktop-detail-payment :deep(.payments-total-value) {
  font-size: var(--t-l);
}

.desktop-detail-payment :deep(.payments-save) {
  margin-top: .6rem;
}

.desktop-detail-payment :deep(.payments-save .btn) {
  width: 100%;
  background: var(--acc) !important;
  box-shadow: none;
  color: var(--on) !important;
}

.desktop-detail-payment :deep(.payments-save .btn),
.desktop-detail-blocked {
  min-height: 3.3rem;
  font-size: 1.15rem;
}

.desktop-detail-payment :deep(.payments-save .btn:hover:enabled) {
  filter: brightness(1.1);
}
</style>
