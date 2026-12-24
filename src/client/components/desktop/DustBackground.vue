<template>
  <div class="dust-background" :class="{'dust-background--still': !getPreferences().desktop_animations}" :style="TerraformingLook.at(greening)" aria-hidden="true">
    <div class="dust-background-sky"></div>
    <div class="dust-background-layer dust-background-dust"></div>
    <div v-if="greening > 0" class="dust-background-layer dust-background-clouds"></div>
    <div class="dust-background-layer dust-background-far"></div>
    <div class="dust-background-layer dust-background-near"></div>
  </div>
</template>

<script setup lang="ts">
import {TerraformingLook} from '@/client/components/desktop/TerraformingLook';
import {getPreferences} from '@/client/utils/PreferencesManager';

defineProps<{
  /** How far Mars is terraformed: from 0, red and dusty, to 1, clean and blue. */
  greening: number;
}>();
</script>

<style scoped>
/* Behind everything in the closest stacking context, but over its background. */
.dust-background {
  position: absolute;
  z-index: -1;
  inset: 0;
  overflow: hidden;
  /* Evening light from the top left. The rest is darker, so that text stays readable on the dust. */
  background: radial-gradient(circle at 20% 0, #b8623c55, transparent 60%), #2a0f1466;
  pointer-events: none;
}

/* The screen has a red background. This turns it blue and green. It stays as dark, so text on it stays readable. */
.dust-background-sky {
  position: absolute;
  inset: 0;
  background: linear-gradient(#1c3350, #38606f 40%, #2f5a4c 70%, #1f3d38);
  opacity: calc(.9 * var(--air));
  transition: opacity 1.2s ease-out;
}

/*
 * Reaches one repetition of the pattern further than the screen, so moving by one repetition shows no edge or seam.
 *
 * Provisional: Q11. The budget is 60 fps and less than 2 ms of main-thread work per frame, on a mid-range laptop with
 * integrated graphics. That is not measured yet, because no machine is chosen. The specs only make sure that the
 * animations of this screen need no repaint, and that only the clocks change while the game waits.
 */
.dust-background-layer {
  position: absolute;
  inset: 0 -640px -640px 0;
  background-size: 640px 640px;
  animation: dust-background-drift 150s linear infinite;
  transition: opacity 1.2s ease-out;
}

.dust-background-dust,
.dust-background-clouds {
  inset: 0 -1280px 0 0;
  background-size: 1280px 900px;
  animation-name: dust-background-wind;
}

.dust-background-dust {
  background-image: url(/assets/board/mars-dust.svg);
  opacity: calc(.3 * var(--dust));
  animation-duration: 110s;
}

.dust-background-clouds {
  background-image: url(/assets/board/mars-clouds.svg);
  opacity: calc(.14 * var(--clouds));
  animation-duration: 180s;
}

/* A little dust always stays, so that the background never stands still, unless the player turned that off. */
.dust-background-far {
  background-image:
    radial-gradient(circle at 80px 120px, #ffd9c4 0 1px, transparent 2px),
    radial-gradient(circle at 310px 60px, #ffd9c4 0 1px, transparent 2px),
    radial-gradient(circle at 520px 260px, #ffd9c4 0 1px, transparent 2px),
    radial-gradient(circle at 210px 380px, #ffd9c4 0 1px, transparent 2px),
    radial-gradient(circle at 430px 520px, #ffd9c4 0 1px, transparent 2px),
    radial-gradient(circle at 40px 560px, #ffd9c4 0 1px, transparent 2px);
  opacity: calc(.25 + .25 * var(--dust));
}

.dust-background-near {
  background-image:
    radial-gradient(circle at 150px 220px, #ffc7a6 0 1.5px, transparent 4px),
    radial-gradient(circle at 470px 120px, #ffc7a6 0 2px, transparent 5px),
    radial-gradient(circle at 590px 430px, #ffc7a6 0 1.5px, transparent 4px),
    radial-gradient(circle at 290px 570px, #ffc7a6 0 2px, transparent 5px);
  opacity: calc(.12 + .28 * var(--dust));
  animation-duration: 85s;
}

@keyframes dust-background-drift {
  to {
    transform: translate(-640px, -640px);
  }
}

@keyframes dust-background-wind {
  to {
    transform: translateX(-1280px);
  }
}

/* The look still follows the terraforming level, but at once. The preference is off by default with reduced motion. */
.dust-background--still > * {
  animation: none;
  transition: none;
}
</style>
