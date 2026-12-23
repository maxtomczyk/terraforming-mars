<template>
  <button type="button" class="space-target" :aria-label="label" :aria-pressed="selected" :title="label" data-test="target">
    <svg viewBox="-32 -37 64 74" aria-hidden="true">
      <path class="space-target-edge" d="M0-37l32 18.5v37L0 37l-32-18.5v-37z" />
      <!-- Sets the white line of the focus off from the light color inside. -->
      <path class="space-target-ring" d="M0-37l32 18.5v37L0 37l-32-18.5v-37z" transform="scale(.84)" />
    </svg>
  </button>
</template>

<script setup lang="ts">
defineProps<{
  /** Name of the space, for the tooltip and assistive technology. */
  label: string;
  /** True when the player chose this space. */
  selected: boolean;
}>();
</script>

<style scoped>
/* One px is one unit of `BoardLayout`. Only the hex takes clicks, because the boxes around the hexes overlap. */
.space-target {
  display: block;
  width: 64px;
  height: 74px;
  padding: 0;
  border: 0;
  background: none;
  clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%);
  cursor: pointer;
  animation: space-target-pulse 1.2s ease-in-out infinite alternate;
}

.space-target svg {
  display: block;
}

/* See-through, so that the player can compare the bonuses. The outer half of the line is cut off. */
.space-target-edge {
  fill: var(--acc);
  fill-opacity: .4;
  stroke: var(--acc);
  stroke-width: 6;
}

.space-target:hover .space-target-edge,
.space-target[aria-pressed=true] .space-target-edge {
  fill-opacity: .7;
}

.space-target-ring {
  display: none;
  fill: none;
  stroke: var(--on);
  stroke-width: 3;
}

/* These lines show the focus, because the outline is cut off. */
.space-target:focus-visible .space-target-edge {
  stroke: #fff;
  stroke-width: 8;
}

.space-target:focus-visible .space-target-ring {
  display: block;
}

.space-target:hover,
.space-target:focus-visible,
.space-target[aria-pressed=true] {
  animation: none;
}

@keyframes space-target-pulse {
  to {
    opacity: .5;
  }
}

@media (prefers-reduced-motion: reduce) {
  .space-target {
    animation: none;
  }
}
</style>
