<template>
  <dialog ref="dialog"
    class="desktop-window desktop-buy"
    :class="{'desktop-buy--wide': isWide}"
    aria-labelledby="desktop-buy-title"
    data-test="buy-cards"
    @close="emit('close')">
    <!-- Escape only closes the window. The answer is sent by the button at the end, and by nothing else. -->
    <div class="desktop-window-head">
      <h2 id="desktop-buy-title">{{ title }}</h2>
      <button type="button"
        class="desktop-window-close"
        :aria-label="$t('Full width')"
        :aria-pressed="isWide"
        :title="$t('Full width')"
        data-test="expand-buy"
        @click="isWide = !isWide">⇔</button>
      <button type="button"
        class="desktop-window-close"
        :aria-label="$t('Close')"
        :title="$t('Close')"
        data-test="close-buy"
        @click="dialog?.close()">×</button>
    </div>
    <!-- Provisional: Q14. The income is left out, because what was paid can't be told from the model. -->
    <p class="desktop-lead" data-test="price">{{ price }}</p>
    <p v-if="limit !== undefined" class="desktop-buy-limit" data-test="limit">{{ limit }}</p>
    <div class="desktop-buy-cards">
      <article v-for="{card, name, selected, blocked} in cards"
        :key="card.name"
        class="desktop-buy-card"
        :class="{'desktop-buy-card--selected': selected}"
        :data-test="card.name">
        <h3 class="desktop-row-title">{{ name }}</h3>
        <CardFacts :card="card" />
        <button type="button"
          class="desktop-row-button desktop-buy-select"
          :disabled="blocked"
          :title="blocked ? limit : undefined"
          :aria-label="name"
          :aria-pressed="selected"
          data-test="select"
          @click="toggle(card.name)">{{ selected ? $t('Selected') : `${thisPlayer.cardCost} M€` }}</button>
      </article>
    </div>
    <div class="desktop-buy-foot">
      <button type="button"
        class="desktop-row-button desktop-buy-confirm"
        :disabled="chosen.length < prompt.min"
        :title="chosen.length < prompt.min ? $t('Not enough cards selected') : undefined"
        data-test="buy"
        @click="emit('respond', {type: 'card', cards: chosen})">{{ buyLabel }}</button>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import {computed, onMounted, ref} from 'vue';
import {showModal} from '@/client/components/HTMLDialogElementCompatibility';
import CardFacts from '@/client/components/desktop/CardFacts.vue';
import {CardSummary} from '@/client/components/desktop/CardSummary';
import {$t, translateTextWithParams} from '@/client/directives/i18n';
import {CardName} from '@/common/cards/CardName';
import {InputResponse} from '@/common/inputs/InputResponse';
import {SelectCardModel} from '@/common/models/PlayerInputModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';

const props = defineProps<{
  playerView: PlayerViewModel;
  /** From `BuyPrompt`. */
  prompt: SelectCardModel;
}>();

const emit = defineEmits<{
  /** The answer to `prompt`. */
  respond: [response: InputResponse];
  /** The player closed the window, and the browser has already moved the focus back. */
  close: [];
}>();

const dialog = ref<HTMLDialogElement>();
/** True while the window is as wide as the screen. */
const isWide = ref(false);

/** In the order the player chose them, as in the original form. Closing the window keeps them. */
const chosen = ref<Array<CardName>>([]);

const thisPlayer = computed(() => props.playerView.thisPlayer);

const title = computed(() => translateTextWithParams('Buy cards for generation ${0}', [String(props.playerView.game.generation)]));

const price = computed(() => {
  const {cardCost, megacredits} = thisPlayer.value;
  return translateTextWithParams('Each card costs ${0} M€. You have ${1} M€.', [String(cardCost), String(megacredits)]);
});

/** Why not every card can be bought, translated. `undefined` when all of them can. */
const limit = computed((): string | undefined => {
  const {cards, max, title} = props.prompt;
  if (cards.length === 0) {
    // The server says that the player can't afford them.
    return $t('There are no cards to buy.');
  }
  return max < cards.length ? $t(title) : undefined;
});

const cards = computed(() => props.prompt.cards.map((card) => {
  const selected = chosen.value.includes(card.name);
  return {
    card,
    name: new CardSummary(card).name,
    selected,
    /** True when no more cards can be chosen. */
    blocked: !selected && chosen.value.length >= props.prompt.max,
  };
}));

const buyLabel = computed((): string => {
  const count = chosen.value.length;
  return count === 0 ?
    $t('Buy none') :
    translateTextWithParams('Buy ${0} for ${1} M€', [String(count), String(count * thisPlayer.value.cardCost)]);
});

function toggle(name: CardName) {
  chosen.value = chosen.value.includes(name) ?
    chosen.value.filter((other) => other !== name) :
    [...chosen.value, name];
}

function show() {
  if (dialog.value !== undefined) {
    showModal(dialog.value);
  }
}

onMounted(show);

defineExpose({show});
</script>

<style scoped>
.desktop-buy {
  /* Room for the answer at the end, which would cover a control that the focus scrolls to. */
  scroll-padding-bottom: 3.8rem;
  width: min(62rem, 100vw - 2.5rem);
}

.desktop-buy.desktop-buy--wide {
  width: calc(100vw - 2.5rem);
}

.desktop-buy-limit {
  margin: .3rem 0 0;
  color: var(--he);
}

.desktop-buy-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: .7rem;
  margin: .8rem 0;
}

.desktop-buy-card {
  display: flex;
  flex-direction: column;
  gap: .55rem;
  min-width: 0;
  min-height: 16rem;
  padding: .8rem;
  border-radius: var(--r);
  background: var(--cell);
}

.desktop-buy-card--selected {
  box-shadow: inset 0 0 0 2px var(--acc);
}

.desktop-buy-select {
  margin-top: auto;
}

/* The answer stays in sight when the cards don't fit in the window. */
.desktop-buy-foot {
  position: sticky;
  z-index: 1;
  bottom: 0;
  display: flex;
  background: var(--panel);
}

.desktop-buy-confirm {
  flex: 1;
  min-height: 3.3rem;
  font-size: 1.15rem;
}
</style>
