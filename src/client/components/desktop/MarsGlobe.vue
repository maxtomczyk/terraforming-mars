<template>
  <div class="mars-globe" :class="{'mars-globe--still': !getPreferences().desktop_animations}" :style="{'--terra': greening, ...TerraformingLook.at(greening)}" aria-hidden="true">
    <div class="mars-globe-glow"></div>
    <svg class="mars-globe-ground" viewBox="-318 -318 636 636">
      <defs>
        <!-- The picture also shows the parameter rings. This hides them. -->
        <clipPath id="mars-globe-clip"><circle r="316" /></clipPath>
        <template v-if="isGreen">
          <mask id="mars-globe-highlands" maskUnits="userSpaceOnUse" v-bind="PICTURE_AREA">
            <image class="mars-globe-highlands" :href="PICTURE" v-bind="PICTURE_AREA" />
          </mask>
          <mask id="mars-globe-lowlands" maskUnits="userSpaceOnUse" v-bind="PICTURE_AREA">
            <image class="mars-globe-lowlands" :href="PICTURE" v-bind="PICTURE_AREA" />
          </mask>
        </template>
      </defs>
      <g clip-path="url(#mars-globe-clip)">
        <image :class="{'mars-globe-saturated': isGreen}" :href="PICTURE" v-bind="PICTURE_AREA" data-test="planet" />
        <template v-if="isGreen">
          <circle class="mars-globe-vegetation" r="318" data-test="greening" />
          <circle class="mars-globe-lush" r="318" mask="url(#mars-globe-highlands)" data-test="greening" />
          <circle class="mars-globe-sea" r="318" mask="url(#mars-globe-lowlands)" data-test="greening" />
        </template>
      </g>
    </svg>
    <div class="mars-globe-relief"></div>
    <!-- Only this moves. The ground can't turn, because the spaces are real places on it. -->
    <div class="mars-globe-sky">
      <div class="mars-globe-wind mars-globe-dust"></div>
      <div v-if="isGreen" class="mars-globe-wind mars-globe-clouds" data-test="clouds"></div>
    </div>
    <div class="mars-globe-shade"></div>
    <div class="mars-globe-air"></div>
  </div>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {TerraformingLook} from '@/client/components/desktop/TerraformingLook';
import {getPreferences} from '@/client/utils/PreferencesManager';

const PICTURE = 'assets/board/mars-large.png';
/** Puts the centre of the planet at 0, 0. */
const PICTURE_AREA = {x: -428.7, y: -424, width: 862, height: 792};

const props = defineProps<{
  /** From 0, red and dusty, to 1, fully green. */
  greening: number;
}>();

/** False while Mars is untouched. Then nothing green or blue is drawn, and there are no clouds. */
const isGreen = computed(() => props.greening > 0);
</script>

<style>
/* Lets `--terra` change gradually. Without support for this, the colours change at once. */
@property --terra {
  syntax: "<number>";
  inherits: true;
  initial-value: 0;
}
</style>

<style scoped>
.mars-globe {
  isolation: isolate;
  transition: --terra 1.2s ease-out;
}

.mars-globe > * {
  position: absolute;
  inset: 0;
  border-radius: 50%;
}

.mars-globe-ground {
  width: 100%;
  height: 100%;
}

.mars-globe-saturated {
  filter: saturate(calc(1 + .3 * var(--terra)));
}

.mars-globe-vegetation {
  fill: #3f9a35;
  mix-blend-mode: color;
  opacity: calc(.85 * var(--terra));
}

.mars-globe-lush {
  fill: #4fae45;
  mix-blend-mode: soft-light;
  opacity: calc(.6 * var(--terra));
}

.mars-globe-sea {
  fill: #1565a0;
  opacity: calc(.8 * var(--terra));
}

/* In the masks, bright terrain lets the most through, or dark terrain. */
.mars-globe-highlands {
  filter: grayscale(1) brightness(2.6);
}

.mars-globe-lowlands {
  filter: grayscale(1) brightness(2.4) contrast(2.2) invert(1);
}

/* Plants and water smooth the ground. */
.mars-globe-relief {
  background: url(/assets/board/mars-relief.svg) 0 0 / 100% 100%;
  opacity: calc(1 - .5 * var(--terra));
}

/* Tilted, like the axis of Mars. */
.mars-globe-sky {
  overflow: hidden;
  transform: rotate(-20deg);
}

/*
 * Two copies of the picture side by side, so moving by one copy shows no seam.
 *
 * These are layers of their own, so the filters, masks and blend modes of the ground are not painted again.
 */
.mars-globe-wind {
  position: absolute;
  inset: 0 -100% 0 0;
  background-size: 50% 100%;
  animation: mars-globe-wind 150s linear infinite;
  transition: opacity 1.2s ease-out;
}

.mars-globe-dust {
  background-image: url(/assets/board/mars-dust.svg);
  opacity: calc(.6 * var(--dust));
  animation-duration: 100s;
}

.mars-globe-clouds {
  background-image: url(/assets/board/mars-clouds.svg);
  opacity: calc(.75 * var(--clouds));
}

@keyframes mars-globe-wind {
  to {
    transform: translateX(-50%);
  }
}

/* The night side is where the picture has it. */
.mars-globe-shade {
  background: radial-gradient(circle at 62% 32%, transparent 45%, #12040a80 90%);
}

.mars-globe-air,
.mars-globe-glow {
  opacity: calc(.75 * var(--air));
  transition: opacity 1.2s ease-out;
}

.mars-globe-air {
  background: radial-gradient(closest-side, transparent 80%, #6fc3f040 92%, #a5e2ffcc);
}

/* `BoardLayout` leaves a margin of 8 around the planet. The glow ends there. */
.mars-globe > .mars-globe-glow {
  inset: -1.25%;
  background: radial-gradient(closest-side, #8fd8ff 97%, transparent);
}

/* The look still follows the terraforming level, but at once. The preference is off by default with reduced motion. */
.mars-globe--still,
.mars-globe--still * {
  animation: none;
  transition: none;
}
</style>
