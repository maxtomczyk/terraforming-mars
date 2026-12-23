<template>
  <section class="desktop-cards" :aria-label="$t(SECTIONS[section])">
    <div class="desktop-cards-head">
      <div class="desktop-sections">
        <button v-for="(name, key) in SECTIONS"
          :key="key"
          type="button"
          class="desktop-section"
          :aria-pressed="key === section"
          :data-test="`section-${key}`"
          @click="section = key">{{ $t(name) }}</button>
      </div>
      <template v-if="section === 'played'">
        <p class="desktop-lead" data-test="deck">{{ deck }}</p>
        <div class="desktop-sections" role="group" :aria-label="$t('Filter')">
          <button v-for="(name, key) in PLAYED_CARD_FILTER_NAMES"
            :key="key"
            type="button"
            class="desktop-section"
            :aria-pressed="key === filter"
            :data-test="`filter-${key}`"
            @click="filter = key">{{ $t(name) }}</button>
        </div>
      </template>
    </div>

    <template v-if="section === 'hand'">
      <!-- Provisional: Q16. The cards are put in order here, because the hand scrolls in the direction of a drag. -->
      <div v-for="({card, summary, playable}, index) in hand"
        :key="card.name"
        class="desktop-item desktop-row"
        :class="{'desktop-cards-dragged': card.name === dragged}"
        :draggable="hand.length > 1"
        :data-test="card.name"
        @dragstart="dragged = card.name"
        @dragover="dragOver(card.name, $event)"
        @dragend="dragged = undefined">
        <div v-if="hand.length > 1" class="desktop-cards-moves">
          <button v-for="{key, step, label, path} in MOVES"
            :key="key"
            type="button"
            class="desktop-cards-move"
            :disabled="hand[index + step] === undefined"
            :aria-label="`${summary.name}: ${$t(label)}`"
            :title="$t(label)"
            :data-test="key"
            @click="move(index, step, $event)">
            <svg viewBox="0 0 16 10" aria-hidden="true"><path :d="path" /></svg>
          </button>
        </div>
        <!-- Otherwise a drag would take only the image. -->
        <img class="desktop-row-icon" :src="summary.icon" alt="" draggable="false">
        <div class="desktop-row-text">
          <h3 class="desktop-row-title">{{ summary.name }}</h3>
          <!-- Provisional: Q6. The server doesn't say why a card can't be played. -->
          <div v-if="playable === false" class="desktop-cards-blocked" data-test="blocked">{{ $t('Cannot be played') }}</div>
          <div v-for="text in summary.actionsAndEffects" :key="text">{{ text }}</div>
          <div v-if="summary.description !== undefined">{{ summary.description }}</div>
        </div>
        <button type="button"
          class="desktop-row-button"
          :aria-label="`${summary.name}: ${summary.price}`"
          data-test="button"
          @click="emit('select', card.name)">{{ summary.price }}</button>
      </div>
      <p v-if="hand.length === 0" class="desktop-lead" data-test="empty">{{ $t('You have no cards in your hand.') }}</p>
    </template>

    <PlayedCardList v-else :player="playerView.thisPlayer" :filter="filter" />
  </section>
</template>

<script setup lang="ts">
import {computed, nextTick, ref} from 'vue';
import {CardSummary} from '@/client/components/desktop/CardSummary';
import {HandOrder} from '@/client/components/desktop/HandOrder';
import {PlayableCards} from '@/client/components/desktop/PlayableCards';
import {PLAYED_CARD_FILTER_NAMES, PlayedCardFilter} from '@/client/components/desktop/PlayedCardFilter';
import PlayedCardList from '@/client/components/desktop/PlayedCardList.vue';
import {$t, translateTextWithParams} from '@/client/directives/i18n';
import {CardName} from '@/common/cards/CardName';
import {CardModel} from '@/common/models/CardModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';

type Section = 'hand' | 'played';

/** The names of the sections, in English. */
const SECTIONS: Readonly<Record<Section, string>> = {
  hand: 'In hand',
  played: 'Played',
};

const MOVES = [
  {key: 'move-up', step: -1, label: 'Move up', path: 'M2 8l6-6 6 6'},
  {key: 'move-down', step: 1, label: 'Move down', path: 'M2 2l6 6 6-6'},
] as const;

const props = defineProps<{
  playerView: PlayerViewModel;
  /** Everything in the hand: preludes, CEOs and projects. */
  cards: ReadonlyArray<CardModel>;
  order: HandOrder;
}>();

const emit = defineEmits<{
  /** The player wants the details of a card in the hand. */
  select: [name: CardName];
}>();

const section = ref<Section>('hand');
const filter = ref<PlayedCardFilter>('all');

/** The card in the hand that the player is dragging. */
const dragged = ref<CardName>();

const hand = computed(() => {
  const playableCards = new PlayableCards(props.playerView);
  return props.order.apply(props.cards).map((card) => ({
    card,
    summary: new CardSummary(card),
    playable: playableCards.has(card),
  }));
});

const handNames = computed(() => hand.value.map(({card}) => card.name));

const deck = computed(() => {
  const {deckSize, discardPileSize} = props.playerView.game;
  return translateTextWithParams('Deck ${0}, discarded ${1}', [String(deckSize), String(discardPileSize)]);
});

/** Swaps a card in the hand with the next one in the direction of `step`. */
async function move(index: number, step: -1 | 1, event: MouseEvent) {
  const button = event.currentTarget as HTMLButtonElement;
  const names = [...handNames.value];
  [names[index], names[index + step]] = [names[index + step], names[index]];
  props.order.set(names);
  await nextTick();
  // A button that moves with its row loses the focus. At the end of the list it is disabled.
  const target = button.disabled ? button.parentElement?.querySelector<HTMLElement>('button:enabled') : button;
  target?.focus();
}

/** Puts the dragged card before or after `target`, whichever half of it the pointer is on. */
function dragOver(target: CardName, event: DragEvent) {
  const source = dragged.value;
  // The card may have left the hand since the drag started.
  if (source === undefined || !handNames.value.includes(source)) {
    return;
  }
  event.preventDefault();
  if (source === target) {
    return;
  }
  const {top, height} = (event.currentTarget as HTMLElement).getBoundingClientRect();
  const isLowerHalf = event.clientY >= top + height / 2;
  const names = handNames.value.filter((name) => name !== source);
  names.splice(names.indexOf(target) + (isLowerHalf ? 1 : 0), 0, source);
  // This event repeats for as long as the pointer is over the card.
  if (names.some((name, index) => name !== handNames.value[index])) {
    props.order.set(names);
  }
}
</script>

<style scoped>
.desktop-cards {
  display: flex;
  flex-direction: column;
  gap: .35rem;
}

.desktop-cards-head {
  position: sticky;
  z-index: 1;
  top: 0;
  display: flex;
  flex-direction: column;
  gap: .35rem;
  background: var(--panel);
}

.desktop-cards-dragged {
  opacity: .5;
}

.desktop-cards-moves {
  flex: none;
  display: flex;
  flex-direction: column;
  margin-left: -.35rem;
}

.desktop-cards-move {
  width: 1.8rem;
  height: 1.6rem;
  padding: 0;
  border: 0;
  border-radius: var(--r-s);
  background: none;
  color: var(--mut);
  cursor: pointer;
}

.desktop-cards-move:hover:enabled {
  background: var(--panel);
}

.desktop-cards-move:disabled {
  opacity: .3;
  cursor: default;
}

/* The panel scrolls, which would cut off an outline around the edge. */
.desktop-cards-move:focus-visible {
  outline-offset: -3px;
}

.desktop-cards-move svg {
  width: .9rem;
  height: .6rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 3;
}

.desktop-cards-blocked {
  color: var(--he);
}
</style>
