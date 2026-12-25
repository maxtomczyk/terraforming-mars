<template>
  <!-- A `div` like the full card, because the symbols are made of them. -->
  <div class="setup-card" :data-card="card.name">
    <div v-if="summary.cost !== undefined" class="setup-card-top">
      <span class="setup-card-cost" data-test="cost">{{ summary.cost }}</span>
      <s v-if="summary.baseCost !== undefined" class="setup-card-base-cost">{{ summary.baseCost }}</s>
      <span class="setup-card-tags"><img v-for="(tag, index) in summary.tags" :key="index" :src="`assets/tags/${tag}.png`" :alt="$t(tag)" :title="$t(tag)" data-test="tag"></span>
    </div>
    <div class="setup-card-top setup-card-top--name">
      <h3 class="setup-card-name" data-test="name">{{ summary.name }}</h3>
      <span v-if="summary.cost === undefined" class="setup-card-tags"><img v-for="(tag, index) in summary.tags" :key="index" :src="`assets/tags/${tag}.png`" :alt="$t(tag)" :title="$t(tag)" data-test="tag"></span>
      <span v-if="money !== undefined" class="setup-card-money" data-test="money">{{ money }} M€</span>
    </div>
    <!-- The styles of the symbols need `card-container`. -->
    <div v-if="requirements.length > 0 || summary.symbols !== undefined" v-i18n class="setup-card-effects card-container" data-test="effects">
      <CardRequirementsComponent v-if="requirements.length > 0" :requirements="requirements" />
      <CardRenderData v-if="summary.symbols !== undefined" :renderData="summary.symbols" />
    </div>
    <p v-for="text in summary.texts" :key="text" class="setup-card-text" data-test="text">{{ text }}</p>
    <details v-if="clientCard.metadata.helpText !== undefined" class="setup-card-text">
      <summary>{{ $t('More about this card') }}</summary>
      <div class="card-help-text" v-html="renderMarkdown(clientCard.metadata.helpText)"></div>
    </details>
    <PointsBadge class="setup-card-points" :card="card" />
  </div>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {getCardOrThrow} from '@/client/cards/ClientCardManifest';
import CardRenderData from '@/client/components/card/CardRenderData.vue';
import CardRequirementsComponent from '@/client/components/card/CardRequirementsComponent.vue';
import PointsBadge from '@/client/components/desktop/PointsBadge.vue';
import {CardSummary} from '@/client/components/desktop/CardSummary';
import {$t} from '@/client/directives/i18n';
import {renderMarkdown} from '@/client/markdown/markdown';
import {CardType} from '@/common/cards/CardType';
import {CardModel} from '@/common/models/CardModel';

/** A card with all that matters for the choice at the start of the game, in less room than the full card. */
const props = defineProps<{
  card: CardModel;
}>();

const clientCard = computed(() => getCardOrThrow(props.card.name));
const summary = computed(() => new CardSummary(props.card));
const requirements = computed(() => clientCard.value.requirements ?? []);

/** The M€ that a corporation starts with. */
const money = computed(() => clientCard.value.type === CardType.CORPORATION ? clientCard.value.startingMegaCredits ?? 0 : undefined);
</script>

<style scoped>
.setup-card {
  container: setup-card / inline-size;
  display: flex;
  flex-direction: column;
  gap: .45rem;
  position: relative;
  box-sizing: border-box;
  height: 100%;
  padding: .6rem .65rem;
  border-radius: var(--r);
  background: var(--cell);
}

.setup-card-top {
  display: flex;
  align-items: center;
  gap: .4rem;
}

/* The tags go below a name that has a long word. */
.setup-card-top--name {
  flex-wrap: wrap;
}

.setup-card-cost {
  color: var(--mc);
  font-size: 1.5rem;
  line-height: 1;
}

.setup-card-base-cost {
  color: var(--mut);
}

.setup-card-tags {
  display: flex;
  gap: .2rem;
  margin-left: auto;
}

.setup-card-tags img {
  width: 1.5rem;
  height: 1.5rem;
  object-fit: contain;
}

.setup-card-name {
  flex: 1 1 min-content;
  /* A very long word may use the padding of the card before it breaks. */
  max-width: calc(100% + .5rem);
  margin: 0;
  font-size: 1.05rem;
  font-weight: 400;
  line-height: 1.15;
  overflow-wrap: break-word;
}

.setup-card-money {
  color: var(--mc);
  font-size: var(--t-l);
  white-space: nowrap;
}

/*
 * Light, because the symbols are made for the background of the full card. Some of them are black.
 *
 * They have fixed sizes, made for 220px, which is what every zoom level below leaves room for.
 */
.setup-card-effects {
  display: flex;
  flex-direction: column;
  align-items: center;
  /* The symbols of a requirement stick out. */
  gap: 10px;
  box-sizing: border-box;
  width: 100%;
  padding: 8px 6px;
  zoom: .55;
  border-radius: 8px;
  background: #ddd3cf;
  color: #000;
  font: bold 16px / 20px Arial, sans-serif;
  text-align: center;
}

@container setup-card (min-width: 165px) {
  .setup-card-effects {
    zoom: .7;
  }
}

@container setup-card (min-width: 220px) {
  .setup-card-effects {
    zoom: .85;
  }
}

/* The full card sizes its contents this way. */
.setup-card-effects :deep(*),
.setup-card-effects :deep(*)::before,
.setup-card-effects :deep(*)::after {
  box-sizing: content-box;
}

.setup-card-effects :deep(.card-rows) {
  margin: 0;
}

.setup-card-effects :deep(.card-corporation-box) {
  gap: 4px;
  min-height: 34px;
  padding-top: 18px;
  padding-bottom: 4px;
}

/* The sentences are below, in a size that can be read. */
.setup-card-effects :deep(.card-description),
.setup-card-effects :deep(.card-vspace) {
  display: none;
}

.setup-card-text {
  margin: 0;
  color: var(--mut);
  font-size: var(--t-s);
  line-height: 1.3;
}

.setup-card-points {
  margin-top: auto;
}
</style>
