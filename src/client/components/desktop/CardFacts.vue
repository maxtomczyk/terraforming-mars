<template>
  <div class="desktop-facts">
    <div class="desktop-facts-symbols">
      <!-- The styles of the symbols need `card-container`. -->
      <div v-if="requirements.length > 0 || renderData !== undefined" v-i18n class="desktop-facts-effects card-container" data-test="effects">
        <CardRequirementsComponent v-if="requirements.length > 0" :requirements="requirements" />
        <CardRenderData v-if="renderData !== undefined" :renderData="renderData" />
      </div>
      <img v-for="(tag, index) in summary.tags"
        :key="index"
        class="desktop-facts-tag"
        :src="`assets/tags/${tag}.png`"
        :alt="$t(tag)"
        :title="$t(tag)"
        data-test="tag">
      <div v-if="summary.points === undefined && metadata.victoryPoints !== undefined" class="desktop-facts-points card-container" data-test="points">
        <CardVictoryPoints :victoryPoints="metadata.victoryPoints" />
      </div>
    </div>
    <p class="desktop-lead" data-test="facts">{{ facts }}</p>
    <p v-if="summary.description !== undefined" class="desktop-facts-description" data-test="description">{{ summary.description }}</p>
    <details v-if="metadata.helpText !== undefined" class="desktop-lead" data-test="help">
      <summary>{{ $t('More about this card') }}</summary>
      <div class="card-help-text" v-html="renderMarkdown(metadata.helpText)"></div>
    </details>
  </div>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {getCardOrThrow} from '@/client/cards/ClientCardManifest';
import CardRenderData from '@/client/components/card/CardRenderData.vue';
import CardRequirementsComponent from '@/client/components/card/CardRequirementsComponent.vue';
import CardVictoryPoints from '@/client/components/card/CardVictoryPoints.vue';
import {CardSummary} from '@/client/components/desktop/CardSummary';
import {$t, translateTextWithParams} from '@/client/directives/i18n';
import {renderMarkdown} from '@/client/markdown/markdown';
import {isICardRenderRoot} from '@/common/cards/render/Types';
import {CardModel} from '@/common/models/CardModel';

const props = defineProps<{
  card: CardModel;
}>();

const clientCard = computed(() => getCardOrThrow(props.card.name));
const metadata = computed(() => clientCard.value.metadata);
const requirements = computed(() => clientCard.value.requirements ?? []);
const summary = computed(() => new CardSummary(props.card));

const renderData = computed(() => {
  const {renderData} = metadata.value;
  return isICardRenderRoot(renderData) ? renderData : undefined;
});

const facts = computed(() => [costText.value, summary.value.points].filter(Boolean).join(', '));

const costText = computed(() => {
  const {kind, cost, baseCost} = summary.value;
  if (kind !== undefined) {
    return kind;
  }
  return baseCost === undefined ?
    translateTextWithParams('Cost ${0} M€', [String(cost)]) :
    translateTextWithParams('Cost ${0} M€ instead of ${1}', [String(cost), String(baseCost)]);
});
</script>

<style scoped>
.desktop-facts {
  container: facts / inline-size;
  display: flex;
  flex-direction: column;
  gap: .6rem;
}

.desktop-facts-symbols {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .5rem;
  padding: .5rem;
  border-radius: var(--r);
  background: var(--cell);
}

/*
 * Light, because the symbols are made for the background of the full card. Some of them are black.
 *
 * They have fixed sizes, made for 220px, which is what every zoom level below leaves room for.
 */
.desktop-facts-effects {
  display: flex;
  flex-direction: column;
  align-items: center;
  box-sizing: border-box;
  width: 100%;
  padding: 8px;
  zoom: .7;
  border-radius: 6px;
  background: #ddd3cf;
  color: #000;
  font: bold 16px / 20px Arial, sans-serif;
  text-align: center;
}

@container facts (min-width: 220px) {
  .desktop-facts-effects {
    zoom: .9;
  }
}

@container facts (min-width: 300px) {
  .desktop-facts-effects {
    zoom: 1.15;
  }
}

@container facts (min-width: 400px) {
  .desktop-facts-effects {
    zoom: 1.4;
  }
}

@container facts (min-width: 500px) {
  .desktop-facts-effects {
    zoom: 1.75;
  }
}

@container facts (min-width: 640px) {
  .desktop-facts-effects {
    zoom: 2.2;
  }
}

/* The full card sizes its contents this way. */
.desktop-facts-effects :deep(*),
.desktop-facts-effects :deep(*)::before,
.desktop-facts-effects :deep(*)::after {
  box-sizing: content-box;
}

.desktop-facts-effects :deep(.card-rows:first-child) {
  margin-top: 0;
}

.desktop-facts-tag {
  width: var(--i-tag);
  height: var(--i-tag);
  object-fit: contain;
}

@container facts (min-width: 300px) {
  .desktop-facts-tag {
    width: var(--i-big);
    height: var(--i-big);
  }
}

/* The badge of the full card, for points that depend on something. */
.desktop-facts-points {
  margin-left: auto;
}

.desktop-facts-points :deep(.card-points) {
  position: static;
}

.desktop-facts-description {
  margin: 0;
  line-height: 1.35;
}

@container facts (min-width: 300px) {
  .desktop-facts-description {
    font-size: 1.2rem;
  }
}
</style>
