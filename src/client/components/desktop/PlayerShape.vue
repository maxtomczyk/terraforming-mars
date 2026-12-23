<template>
  <svg viewBox="-9 -9 18 18" aria-hidden="true" :style="{fill: `var(--player-${color})`}" stroke="#1c0c14">
    <path :d="SHAPES[color]" fill-rule="evenodd" />
  </svg>
</template>

<script setup lang="ts">
import {Color} from '@/common/Color';

/** Outline for every color, so that color is not the only signal. They resemble `SYMBOL_FOR_COLOR`. */
const SHAPES: Readonly<Record<Color, string>> = {
  red: 'M0-7.5L7.5 6h-15z',
  blue: 'M-2.5-7.5h5v5h5v5h-5v5h-5v-5h-5v-5h5z',
  black: 'M0 7.5L7.5-6h-15z',
  yellow: 'M0-8L1.5-2.6 6.9-4 3 0 6.9 4 1.5 2.6 0 8-1.5 2.6-6.9 4-3 0-6.9-4-1.5-2.6z',
  green: 'M0-7.5L7.5 0 0 7.5-7.5 0z',
  purple: 'M-6.5 0a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0z',
  orange: 'M-6-6H6V6H-6z',
  pink: 'M0-8L8 0 0 8-8 0zM0-3.5L-3.5 0 0 3.5 3.5 0z',
  turquoise: 'M-7-4L-4-7 0-3 4-7 7-4 3 0 7 4 4 7 0 3-4 7-7 4-3 0z',
  clear: 'M-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0zM-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0z',
  // Not player colors, but they mark spaces on the map.
  neutral: 'M0-7.5L7.1-2.3 4.4 6.1h-8.8L-7.1-2.3z',
  bronze: 'M-3.7-6.5h7.4L7.5 0 3.7 6.5h-7.4L-7.5 0z',
};

defineProps<{
  color: Color;
}>();
</script>
