<template>
  <section class="desktop-resource-column" :aria-label="$t('Resources and production')">
    <div v-for="row in ResourceSummary.all(player)" :key="row.type" class="desktop-resource" :data-test="row.type">
      <img class="desktop-resource-icon" :src="row.icon" alt="">
      <span class="desktop-resource-amount">
        <span data-test="amount">{{ row.amount }}</span>
        <img v-if="row.shield !== undefined"
          class="desktop-resource-shield"
          :src="row.shield.icon"
          :alt="$t(row.shield.text)"
          :title="$t(row.shield.text)"
          data-test="protection">
      </span>
      <span class="desktop-resource-amount">
        <img v-if="row.productionShield !== undefined"
          class="desktop-resource-shield"
          :src="row.productionShield.icon"
          :alt="$t(row.productionShield.text)"
          :title="$t(row.productionShield.text)"
          data-test="production-protection">
        <span class="desktop-resource-production" :title="$t('Production count')" data-test="production">{{ row.production }}</span>
      </span>
      <span class="desktop-resource-caption">
        <span data-test="name">{{ row.name }}</span>
        <span v-if="row.value !== undefined"
          class="desktop-resource-value"
          :title="translateTextWithParams('Worth ${0} M€ each', [String(row.value)])"
          data-test="value">{{ row.value }} M€</span>
      </span>
    </div>
  </section>
</template>

<script setup lang="ts">
import {ResourceSummary} from '@/client/components/desktop/ResourceSummary';
import {translateTextWithParams} from '@/client/directives/i18n';
import {PublicPlayerModel} from '@/common/models/PlayerModel';

defineProps<{
  player: PublicPlayerModel;
}>();
</script>

<style scoped>
.desktop-resource-column {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: .4rem;
  height: 100%;
}

.desktop-resource {
  flex: 1;
  display: grid;
  grid-template-columns: var(--i-res) minmax(2.2rem, 1fr) auto;
  align-content: center;
  align-items: center;
  column-gap: .6rem;
  min-height: 0;
  max-height: 7rem;
  padding: .2rem .7rem;
  border-radius: var(--r);
  background: var(--panel);
}

.desktop-resource-icon {
  grid-row: 1 / 3;
  width: var(--i-res);
  height: var(--i-res);
  object-fit: contain;
}

.desktop-resource-amount {
  display: flex;
  align-items: center;
  gap: .3rem;
  font-size: var(--t-xl);
  line-height: 1.1;
}

/* The images are black. */
.desktop-resource-shield {
  flex: none;
  width: var(--i-own);
  height: var(--i-own);
  filter: invert(1);
}

.desktop-resource-production {
  padding: .15rem .35rem;
  border-radius: .3rem;
  background: var(--prod) url(/assets/misc/production.png) center / 4rem;
  font-size: var(--t-m);
  line-height: 1.2;
}

.desktop-resource-caption {
  grid-column: 2 / -1;
  display: flex;
  justify-content: space-between;
  gap: .6rem;
  color: var(--mut);
  font-size: var(--t-s);
  white-space: nowrap;
}

.desktop-resource-value {
  color: var(--mc);
}
</style>
