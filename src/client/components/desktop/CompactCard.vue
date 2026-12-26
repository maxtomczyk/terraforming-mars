<template>
  <button type="button"
    class="desktop-card"
    :class="{'desktop-card--folded': folded}"
    :aria-pressed="selected"
    :aria-label="description"
    @click="emit('select')">
    <span v-if="summary.colorClass !== undefined" class="desktop-card-stripe" :class="summary.colorClass" data-test="stripe"></span>
    <span class="desktop-card-top">
      <span class="desktop-card-cost" data-test="cost">{{ summary.cost ?? summary.kind }}</span>
      <s v-if="summary.baseCost !== undefined && !folded" class="desktop-card-base-cost" data-test="base-cost">{{ summary.baseCost }}</s>
      <span v-if="!folded" class="desktop-card-tags">
        <img v-for="(tag, index) in summary.tags" :key="index" :src="`assets/tags/${tag}.png`" alt="" data-test="tag">
      </span>
    </span>
    <span class="desktop-card-name" data-test="name">{{ summary.name }}</span>
    <!-- The styles of the requirements need `card-container`. -->
    <span v-if="requirements.length > 0 && !folded" v-i18n class="desktop-card-requirements card-container" data-test="requirements">
      <CardRequirementsComponent :requirements="requirements" />
    </span>
    <!-- Stays mounted while folded, so that it is measured again when it reappears. -->
    <span v-show="!folded"
      ref="effects"
      class="desktop-card-effects"
      :class="{'desktop-card-effects--dense': !isReadable}"
      data-test="effects">
      <!-- The styles of the symbols need `card-container`. -->
      <div v-if="renderData !== undefined" ref="symbols" v-i18n class="desktop-card-symbols card-container">
        <CardRenderData :renderData="renderData" />
      </div>
      <span v-if="!isReadable" class="desktop-card-hint" data-test="hint">{{ $t('See the details') }}</span>
    </span>
    <span v-if="!folded" class="desktop-card-foot">
      <span :class="{'desktop-card-blocked': playable === false}" data-test="status">{{ status }}</span>
      <PointsBadge :card="card" />
    </span>
    <PointsBadge v-else :card="card" />
  </button>
</template>

<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue';
import {getCardOrThrow} from '@/client/cards/ClientCardManifest';
import CardRenderData from '@/client/components/card/CardRenderData.vue';
import CardRequirementsComponent from '@/client/components/card/CardRequirementsComponent.vue';
import PointsBadge from '@/client/components/desktop/PointsBadge.vue';
import {CardSummary} from '@/client/components/desktop/CardSummary';
import {$t} from '@/client/directives/i18n';
import {isICardRenderRoot} from '@/common/cards/render/Types';
import {CardModel} from '@/common/models/CardModel';

/** Height, in the symbols' own pixels, that fills the box at full size. A 30px symbol is then `--i-fx` tall. */
const FULL_SIZE_HEIGHT = 71;
/** Below this, the smallest text, which is 14px, would be less than 10px. */
const MIN_SCALE = 10 / 14;
/** Sizes to try between full size and `MIN_SCALE`. */
const SCALE_STEPS = 6;

const props = withDefaults(defineProps<{
  card: CardModel;
  /** Whether the card can be played now. `undefined` when the server has not said, as on another player's turn. */
  playable?: boolean;
  selected?: boolean;
  /** True to show only the cost and the name. */
  folded?: boolean;
  /** Translated. Takes the place of whether the card can be played, as on a card that was played. */
  statusText?: string;
}>(), {
  // Vue turns a missing boolean into `false`.
  playable: undefined,
  selected: false,
  folded: false,
});

const emit = defineEmits<{
  select: [];
}>();

const effects = ref<HTMLElement>();
const symbols = ref<HTMLElement>();

const clientCard = computed(() => getCardOrThrow(props.card.name));
const summary = computed(() => new CardSummary(props.card));

const requirements = computed(() => clientCard.value.requirements ?? []);

const renderData = computed(() => {
  const {renderData} = clientCard.value.metadata;
  return isICardRenderRoot(renderData) ? renderData : undefined;
});

/** Provisional: Q5. True when the effects fit at a size that can be read. Otherwise only the detail shows them. */
const isReadable = ref(renderData.value !== undefined);

/** Provisional: Q6. The server doesn't say why a card can't be played. */
const status = computed((): string => {
  if (props.statusText !== undefined) {
    return props.statusText;
  }
  if (props.playable === undefined) {
    return '';
  }
  return $t(props.playable ? 'Playable' : 'Cannot be played');
});

const description = computed(() => [summary.value.name, summary.value.price, summary.value.points, status.value].filter(Boolean).join(', '));

/** Shows the symbols at the largest size at which all of them fit in the box, if that can be read. */
function fitSymbols() {
  const box = effects.value;
  const content = symbols.value;
  // The box has no size while it is hidden.
  if (box === undefined || content === undefined || box.clientWidth === 0) {
    return;
  }
  const {clientWidth, clientHeight} = box;
  const fullScale = clientHeight / FULL_SIZE_HEIGHT;
  for (let step = 0; step <= SCALE_STEPS; step++) {
    const scale = fullScale - (fullScale - MIN_SCALE) * step / SCALE_STEPS;
    const width = Math.floor(clientWidth / scale);
    // Smaller symbols have more room, so more of them go side by side.
    content.style.width = `${width}px`;
    if (content.scrollWidth <= width && content.scrollHeight <= clientHeight / scale) {
      content.style.setProperty('--scale', String(scale));
      // Without a height, all there is to show is text, which only the detail has.
      isReadable.value = content.scrollHeight > 0;
      return;
    }
  }
  isReadable.value = false;
}

// The symbols have fixed sizes, made for the full card, so they need a scale factor, which CSS can't derive from a size.
let observer: ResizeObserver | undefined;

onMounted(() => {
  observer = new ResizeObserver(fitSymbols);
  if (effects.value !== undefined) {
    observer.observe(effects.value);
  }
});

onBeforeUnmount(() => {
  observer?.disconnect();
});
</script>

<style scoped>
.desktop-card {
  --points-zoom: .6;

  display: flex;
  flex-direction: column;
  gap: .35rem;
  min-width: 0;
  padding: .5rem .65rem;
  border: 0;
  border-radius: var(--r);
  background: var(--cell);
  box-shadow: inset 0 0 0 1px var(--line);
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

/* Across the top edge, over the padding. */
.desktop-card-stripe {
  flex: none;
  height: .3rem;
  margin: -.5rem -.65rem 0;
  border-radius: var(--r) var(--r) 0 0;
}

/* A folded card is a row, so the colour runs down its left edge. */
.desktop-card--folded .desktop-card-stripe {
  align-self: stretch;
  width: .3rem;
  height: auto;
  margin: -.25rem 0 -.25rem -.65rem;
  border-radius: var(--r) 0 0 var(--r);
}

.desktop-card:hover {
  box-shadow: inset 0 0 0 2px var(--mut);
}

.desktop-card[aria-pressed="true"] {
  box-shadow: inset 0 0 0 3px var(--acc);
  transform: translateY(-.45rem);
}

/* The hand scrolls, which would cut off an outline around the edge. */
.desktop-card:focus-visible {
  outline-offset: -3px;
}

/* Leaves the line that marks the selected card in sight. */
.desktop-card[aria-pressed="true"]:focus-visible {
  outline-offset: -6px;
}

.desktop-card-top {
  display: flex;
  align-items: center;
  gap: .35rem;
  min-height: var(--i-tag);
}

.desktop-card-cost {
  color: var(--mc);
  font-size: var(--t-xl);
  line-height: 1;
}

.desktop-card-base-cost {
  color: var(--mut);
}

.desktop-card-tags {
  display: flex;
  justify-content: flex-end;
  gap: .25rem;
  min-width: 0;
  margin-left: auto;
}

/* A few cards have so many tags that they must shrink. */
.desktop-card-tags img {
  flex: 0 1 var(--i-tag);
  min-width: 0;
  height: var(--i-tag);
  object-fit: contain;
}

.desktop-card-name {
  font-size: 1.05rem;
  line-height: 1.15;
}

/* The requirements of the full card, smaller. */
.desktop-card-requirements {
  zoom: .7;
  color: #000;
  font: bold 16px / 20px Arial, sans-serif;
  text-align: center;
}

.desktop-card-requirements :deep(.card-requirements) {
  position: static;
  width: 100%;
  margin: 0;
}

/* Light, because the symbols are made for the background of the full card. Some of them are black. */
.desktop-card-effects {
  position: relative;
  height: 5rem;
  margin-top: auto;
  overflow: hidden;
  border-radius: .35rem;
  background: #ddd3cf;
  color: #000;
}

.desktop-card-effects--dense {
  background: none;
  color: var(--mut);
}

.desktop-card-effects--dense .desktop-card-symbols {
  visibility: hidden;
}

.desktop-card-hint {
  position: absolute;
  bottom: 0;
  left: 0;
  font-size: var(--t-s);
}

.desktop-card-symbols {
  position: absolute;
  top: 50%;
  left: 0;
  transform: translateY(-50%) scale(var(--scale, 1));
  transform-origin: 0 50%;
  font: bold 16px / 20px Arial, sans-serif;
  text-align: center;
}

/* The full card sizes its contents this way. */
.desktop-card-symbols :deep(*),
.desktop-card-symbols :deep(*)::before,
.desktop-card-symbols :deep(*)::after {
  box-sizing: content-box;
}

.desktop-card-symbols :deep(.card-rows) {
  flex-flow: row wrap;
  justify-content: center;
  gap: 2px 8px;
  margin: 0;
}

.desktop-card-symbols :deep(.card-row) {
  margin: 0;
}

/* Symbols that don't fit must stick out, not shrink. Otherwise `fitSymbols` can't tell. */
.desktop-card-symbols :deep(.card-rows *) {
  flex-shrink: 0;
}

/* Sentences are for the detail. */
.desktop-card-symbols :deep(.card-description),
.desktop-card-symbols :deep(.card-vspace) {
  display: none;
}

/* The smallest text. `MIN_SCALE` relies on this size. */
.desktop-card-symbols :deep(.card-text-normal),
.desktop-card-symbols :deep(.card-text-size--XS),
.desktop-card-symbols :deep(.card-or--tiny),
.desktop-card-symbols :deep(.card-slash--tiny) {
  max-width: 200px;
  font-size: 14px;
  line-height: 15px;
}

.desktop-card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: .35rem;
  /* As high as the badge, so that the symbols of all cards are at the same height. */
  min-height: max(1.5rem, 28px);
  color: var(--acc);
  font-size: var(--t-s);
  line-height: 1.1;
}

.desktop-card-blocked {
  color: var(--he);
}

.desktop-card--folded {
  flex-direction: row;
  align-items: center;
  gap: .6rem;
  min-height: 3rem;
  padding: .25rem .65rem;
}
</style>
