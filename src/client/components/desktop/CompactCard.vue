<template>
  <button type="button"
    class="desktop-card"
    :class="{'desktop-card--folded': folded}"
    :aria-pressed="selected"
    :aria-label="description"
    @click="emit('select')">
    <span class="desktop-card-top">
      <span class="desktop-card-cost" data-test="cost">{{ cost ?? kind }}</span>
      <s v-if="baseCost !== undefined && !folded" class="desktop-card-base-cost" data-test="base-cost">{{ baseCost }}</s>
      <span v-if="!folded" class="desktop-card-tags">
        <img v-for="(tag, index) in tags" :key="index" :src="`assets/tags/${tag}.png`" alt="" data-test="tag">
      </span>
    </span>
    <span class="desktop-card-name" data-test="name">{{ name }}</span>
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
      <span v-if="typeof victoryPoints === 'number'" class="desktop-card-points" data-test="points">{{ String(victoryPoints).replace('-', '−') }} {{ $t('VP') }}</span>
      <span v-else-if="victoryPoints !== undefined" class="desktop-card-points card-container" data-test="points">
        <CardVictoryPoints :victoryPoints="victoryPoints" />
      </span>
    </span>
  </button>
</template>

<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue';
import {getCardOrThrow} from '@/client/cards/ClientCardManifest';
import CardRenderData from '@/client/components/card/CardRenderData.vue';
import CardVictoryPoints from '@/client/components/card/CardVictoryPoints.vue';
import {$t} from '@/client/directives/i18n';
import {getPreferences} from '@/client/utils/PreferencesManager';
import {CardType} from '@/common/cards/CardType';
import {isICardRenderRoot} from '@/common/cards/render/Types';
import {Tag} from '@/common/cards/Tag';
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
/** The translated name. Some names have a suffix that sets them apart from another card. */
const name = computed(() => $t(props.card.name.split(':')[0]));
const victoryPoints = computed(() => clientCard.value.metadata.victoryPoints);

const renderData = computed(() => {
  const {renderData} = clientCard.value.metadata;
  return isICardRenderRoot(renderData) ? renderData : undefined;
});

/** Provisional: Q5. True when the effects fit at a size that can be read. Otherwise only the detail shows them. */
const isReadable = ref(renderData.value !== undefined);

/** What the card is, for cards without a cost. */
const kind = computed(() => {
  switch (clientCard.value.type) {
  case CardType.PRELUDE: return $t('Prelude');
  case CardType.CEO: return $t('CEO');
  default: return undefined;
  }
});

/** The cost with discounts, or the printed one if the player hides discounts, as in `CardCost`. */
const cost = computed((): number | undefined => {
  if (kind.value !== undefined) {
    return undefined;
  }
  const printed = clientCard.value.cost;
  return getPreferences().hide_discount_on_cards ? printed : props.card.calculatedCost ?? printed;
});

/** The printed cost. `undefined` when it is the same as `cost`. */
const baseCost = computed((): number | undefined => {
  const printed = clientCard.value.cost;
  return cost.value === undefined || cost.value === printed ? undefined : printed;
});

const tags = computed((): ReadonlyArray<Tag> => {
  const {cloneTag} = props.card;
  const tags = clientCard.value.tags.map((tag) => tag === Tag.CLONE ? cloneTag ?? tag : tag);
  return clientCard.value.type === CardType.EVENT ? [...tags, Tag.EVENT] : tags;
});

/** Provisional: Q6. The server doesn't say why a card can't be played. */
const status = computed((): string => {
  if (props.playable === undefined) {
    return '';
  }
  return $t(props.playable ? 'Playable' : 'Cannot be played');
});

const description = computed(() => {
  const price = cost.value === undefined ? kind.value : `${cost.value} M€`;
  return [name.value, price, status.value].filter(Boolean).join(', ');
});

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
  min-height: 1.5rem;
  color: var(--acc);
  font-size: var(--t-s);
  line-height: 1.1;
}

.desktop-card-blocked {
  color: var(--he);
}

.desktop-card-points {
  flex: none;
  margin-left: auto;
  color: var(--mc);
  font-size: var(--t-m);
}

/* The badge of the full card, for points that depend on something. */
.desktop-card-points :deep(.card-points) {
  position: static;
  zoom: .55;
}

.desktop-card--folded {
  flex-direction: row;
  align-items: center;
  gap: .6rem;
  min-height: 3rem;
  padding: .25rem .65rem;
}
</style>
