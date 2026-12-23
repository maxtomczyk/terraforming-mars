<template>
  <section class="desktop-resource-column" :aria-label="$t('Resources and production')">
    <div v-for="row in rows" :key="row.type" class="desktop-resource" :data-test="row.type">
      <img class="desktop-resource-icon" :src="row.icon" alt="">
      <span class="desktop-resource-amount">
        <span data-test="amount">{{ row.amount }}</span>
        <img v-if="row.protection !== 'off'"
          class="desktop-resource-shield"
          :src="SHIELDS[row.protection].icon"
          :alt="$t(SHIELDS[row.protection].text)"
          :title="$t(SHIELDS[row.protection].text)"
          data-test="protection">
      </span>
      <span class="desktop-resource-amount">
        <img v-if="row.isProductionProtected"
          class="desktop-resource-shield"
          :src="SHIELDS.on.icon"
          :alt="$t('Protected production')"
          :title="$t('Protected production')"
          data-test="production-protection">
        <span class="desktop-resource-production" :title="$t('Production count')" data-test="production">{{ signed(row.production) }}</span>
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
import {computed} from 'vue';
import {$t, translateTextWithParams} from '@/client/directives/i18n';
import {getPreferences} from '@/client/utils/PreferencesManager';
import {CardName} from '@/common/cards/CardName';
import {DEFAULT_STEEL_VALUE, DEFAULT_TITANIUM_VALUE} from '@/common/constants';
import {Protection, PublicPlayerModel} from '@/common/models/PlayerModel';
import {ALL_RESOURCES, Resource} from '@/common/Resource';

const ICONS: Readonly<Record<Resource, string>> = {
  megacredits: 'assets/resources/megacredit.png',
  steel: 'assets/resources/steel.png',
  titanium: 'assets/resources/titanium.png',
  plants: 'assets/resources/plant.png',
  energy: 'assets/resources/power.png',
  heat: 'assets/resources/heat.png',
};

const NAMES: Readonly<Record<Exclude<Resource, 'megacredits'>, string>> = {
  steel: 'Steel',
  titanium: 'Titanium',
  plants: 'Plants',
  energy: 'Energy',
  heat: 'Heat',
};

const PRODUCTION_FIELDS = {
  megacredits: 'megacreditProduction',
  steel: 'steelProduction',
  titanium: 'titaniumProduction',
  plants: 'plantProduction',
  energy: 'energyProduction',
  heat: 'heatProduction',
} as const satisfies Record<Resource, keyof PublicPlayerModel>;

const SHIELDS: Readonly<Record<Exclude<Protection, 'off'>, {icon: string, text: string}>> = {
  on: {icon: 'assets/misc/shield-icon.png', text: 'Protected resources'},
  half: {icon: 'assets/misc/half-shield-icon.png', text: 'Half protected resources'},
};

const props = defineProps<{
  player: PublicPlayerModel;
}>();

const rows = computed(() => ALL_RESOURCES.map((type) => ({
  type,
  icon: ICONS[type],
  // The currency has the same symbol in every language.
  name: type === Resource.MEGACREDITS ? 'M€' : $t(NAMES[type]),
  amount: props.player[type],
  production: props.player[PRODUCTION_FIELDS[type]],
  protection: props.player.protectedResources[type],
  isProductionProtected: props.player.protectedProduction[type] === 'on',
  value: valueOf(type),
})));

/** What one `type` pays for, in M€. `undefined` when that isn't worth showing. Same rules as `PlayerResource`. */
function valueOf(type: Resource): number | undefined {
  const {steelValue, titaniumValue, tableau} = props.player;
  const learnerMode = getPreferences().learner_mode;
  switch (type) {
  case Resource.STEEL: return learnerMode || steelValue > DEFAULT_STEEL_VALUE ? steelValue : undefined;
  case Resource.TITANIUM: return learnerMode || titaniumValue > DEFAULT_TITANIUM_VALUE ? titaniumValue : undefined;
  case Resource.HEAT: return tableau.some((card) => card.name === CardName.HELION) ? 1 : undefined;
  default: return undefined;
  }
}

/** Formats `production` with a plus sign, or with a minus sign instead of a hyphen. */
function signed(production: number): string {
  return production > 0 ? `+${production}` : String(production).replace('-', '−');
}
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
