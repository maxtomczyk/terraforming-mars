<template>
  <section ref="root" class="desktop-detail" tabindex="-1" :aria-label="summary.name">
    <div class="desktop-detail-symbols">
      <!-- The styles of the symbols need `card-container`. -->
      <div v-if="requirements.length > 0 || renderData !== undefined" v-i18n class="desktop-detail-effects card-container" data-test="effects">
        <CardRequirementsComponent v-if="requirements.length > 0" :requirements="requirements" />
        <CardRenderData v-if="renderData !== undefined" :renderData="renderData" />
      </div>
      <img v-for="(tag, index) in summary.tags"
        :key="index"
        class="desktop-detail-tag"
        :src="`assets/tags/${tag}.png`"
        :alt="$t(tag)"
        :title="$t(tag)"
        data-test="tag">
      <div v-if="summary.points === undefined && metadata.victoryPoints !== undefined" class="desktop-detail-points card-container" data-test="points">
        <CardVictoryPoints :victoryPoints="metadata.victoryPoints" />
      </div>
    </div>
    <p class="desktop-lead" data-test="facts">{{ facts }}</p>
    <p v-if="summary.description !== undefined" class="desktop-detail-description" data-test="description">{{ summary.description }}</p>
    <details v-if="metadata.helpText !== undefined" class="desktop-lead" data-test="help">
      <summary>{{ $t('More about this card') }}</summary>
      <div class="card-help-text" v-html="renderMarkdown(metadata.helpText)"></div>
    </details>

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
import {getCardOrThrow} from '@/client/cards/ClientCardManifest';
import SelectProjectCardToPlay from '@/client/components/SelectProjectCardToPlay.vue';
import CardRenderData from '@/client/components/card/CardRenderData.vue';
import CardRequirementsComponent from '@/client/components/card/CardRequirementsComponent.vue';
import CardVictoryPoints from '@/client/components/card/CardVictoryPoints.vue';
import {ActionBlocker} from '@/client/components/desktop/ActionBlocker';
import {ActionMenu} from '@/client/components/desktop/ActionMenu';
import {CardSummary} from '@/client/components/desktop/CardSummary';
import {PlayableCards} from '@/client/components/desktop/PlayableCards';
import {$t, translateTextWithParams} from '@/client/directives/i18n';
import {renderMarkdown} from '@/client/markdown/markdown';
import {isICardRenderRoot} from '@/common/cards/render/Types';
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
  container: detail / inline-size;
  display: flex;
  flex-direction: column;
  gap: .6rem;
}

/* The panel scrolls, which would cut off an outline around the edge. */
.desktop-detail:focus-visible {
  outline-offset: -3px;
}

.desktop-detail-symbols {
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
.desktop-detail-effects {
  display: flex;
  flex-direction: column;
  align-items: center;
  box-sizing: border-box;
  width: 100%;
  padding: 8px;
  zoom: 1.15;
  border-radius: 6px;
  background: #ddd3cf;
  color: #000;
  font: bold 16px / 20px Arial, sans-serif;
  text-align: center;
}

@container detail (min-width: 400px) {
  .desktop-detail-effects {
    zoom: 1.4;
  }
}

@container detail (min-width: 500px) {
  .desktop-detail-effects {
    zoom: 1.75;
  }
}

@container detail (min-width: 640px) {
  .desktop-detail-effects {
    zoom: 2.2;
  }
}

/* The full card sizes its contents this way. */
.desktop-detail-effects :deep(*),
.desktop-detail-effects :deep(*)::before,
.desktop-detail-effects :deep(*)::after {
  box-sizing: content-box;
}

.desktop-detail-effects :deep(.card-rows:first-child) {
  margin-top: 0;
}

.desktop-detail-tag {
  width: var(--i-big);
  height: var(--i-big);
  object-fit: contain;
}

/* The badge of the full card, for points that depend on something. */
.desktop-detail-points {
  margin-left: auto;
}

.desktop-detail-points :deep(.card-points) {
  position: static;
}

.desktop-detail-description {
  margin: 0;
  font-size: 1.2rem;
  line-height: 1.35;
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
