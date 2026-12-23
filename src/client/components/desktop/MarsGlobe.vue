<template>
  <svg class="mars-globe" viewBox="-318 -318 636 636" :style="{'--terra': greening}" aria-hidden="true">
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
        <radialGradient id="mars-globe-rim">
          <stop offset=".86" stop-color="#8fe3e0" stop-opacity="0" />
          <stop offset="1" stop-color="#8fe3e0" />
        </radialGradient>
      </template>
    </defs>
    <g clip-path="url(#mars-globe-clip)">
      <image :class="{'mars-globe-saturated': isGreen}" :href="PICTURE" v-bind="PICTURE_AREA" data-test="planet" />
      <template v-if="isGreen">
        <circle class="mars-globe-vegetation" r="318" data-test="greening" />
        <circle class="mars-globe-lush" r="318" mask="url(#mars-globe-highlands)" data-test="greening" />
        <circle class="mars-globe-sea" r="318" mask="url(#mars-globe-lowlands)" data-test="greening" />
        <circle class="mars-globe-air" r="318" fill="url(#mars-globe-rim)" data-test="greening" />
      </template>
    </g>
  </svg>
</template>

<script setup lang="ts">
import {computed} from 'vue';

const PICTURE = 'assets/board/mars-large.png';
/** Puts the centre of the planet at 0, 0. */
const PICTURE_AREA = {x: -428.7, y: -424, width: 862, height: 792};

const props = defineProps<{
  /** From 0, the planet as in the picture, to 1, fully green. */
  greening: number;
}>();

/** False while the picture has to stay as it is. Then nothing is drawn over it. */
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
  display: block;
  transition: --terra 1.2s ease-out;
}

@media (prefers-reduced-motion: reduce) {
  .mars-globe {
    transition: none;
  }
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
  fill: #176f8c;
  opacity: calc(.65 * var(--terra));
}

.mars-globe-air {
  opacity: calc(.75 * var(--terra));
}

/* In the masks, bright terrain lets the most through, or dark terrain. */
.mars-globe-highlands {
  filter: grayscale(1) brightness(2.6);
}

.mars-globe-lowlands {
  filter: grayscale(1) brightness(2.4) contrast(2.2) invert(1);
}
</style>
