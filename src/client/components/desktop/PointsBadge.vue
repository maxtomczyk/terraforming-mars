<template>
  <span v-if="victoryPoints" class="points-badge card-container" role="img" :aria-label="label" :title="label" data-test="points">
    <CardVictoryPoints :victoryPoints="victoryPoints" />
  </span>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {getCardOrThrow} from '@/client/cards/ClientCardManifest';
import CardVictoryPoints from '@/client/components/card/CardVictoryPoints.vue';
import {CardSummary} from '@/client/components/desktop/CardSummary';
import {$t} from '@/client/directives/i18n';
import {CardModel} from '@/common/models/CardModel';

/** The badge of the full card that says how many points it gives. Nothing for a card that gives none. Goes bottom right. The styles of the badge need `card-container`. */
const props = defineProps<{
  card: CardModel;
}>();

const victoryPoints = computed(() => getCardOrThrow(props.card.name).metadata.victoryPoints);

/** Points that depend on something have no number to say. */
const label = computed(() => new CardSummary(props.card).points ?? $t('Victory Points'));
</script>

<style scoped>
.points-badge {
  display: block;
  flex: none;
  margin-left: auto;
}

/* The full card puts it in the corner. Here the text of the card must not run below it. */
.points-badge :deep(.card-points) {
  position: static;
  zoom: var(--points-zoom, .7);
}
</style>
