<template>
  <nav class="desktop-rail" :aria-label="$t('Panels')">
    <button v-for="tab in tabs"
      :key="tab"
      type="button"
      class="desktop-rail-button"
      :aria-pressed="tab === selected"
      :data-test="tab"
      @click="emit('select', tab)">
      <span v-if="tab === 'players'" class="desktop-rail-shapes" aria-hidden="true">
        <svg viewBox="-9 -9 18 18"><path d="M0-7.5L7.5 0 0 7.5-7.5 0z" fill="var(--me)" stroke="#1c0c14" /></svg>
        <svg viewBox="-9 -9 18 18"><circle r="6.5" fill="var(--z)" stroke="#1c0c14" /></svg>
        <svg viewBox="-9 -9 18 18"><path d="M-6-6H6V6H-6z" fill="var(--b)" stroke="#1c0c14" /></svg>
        <svg viewBox="-9 -9 18 18"><path d="M0-7.5L7.5 6h-15z" fill="var(--f)" stroke="#1c0c14" /></svg>
      </span>
      <img v-else class="desktop-rail-icon" :class="'desktop-rail-icon--' + tab" :src="ICONS[tab]" alt="">
      {{ $t(PANEL_TAB_NAMES[tab]) }}
    </button>
  </nav>
</template>

<script setup lang="ts">
import {PANEL_TAB_NAMES, PanelTab} from '@/client/components/desktop/PanelTab';

const ICONS: Readonly<Record<Exclude<PanelTab, 'players'>, string>> = {
  now: 'assets/misc/circle-checkmark.png',
  cards: 'assets/sidebar/preferences_cards.png',
  actions: 'assets/sidebar/preferences_actions.png',
  colonies: 'assets/sidebar/preferences_colony.png',
  politics: 'assets/parties/parties.png',
  goals: 'assets/ma/terraformer.png',
};

defineProps<{
  tabs: ReadonlyArray<PanelTab>;
  /** The tab on screen. `undefined` while the panel is hidden. */
  selected: PanelTab | undefined;
}>();

const emit = defineEmits<{
  select: [tab: PanelTab];
}>();
</script>

<style scoped>
.desktop-rail {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: .4rem;
}

.desktop-rail-button {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: .2rem;
  min-height: 0;
  max-height: 5.6rem;
  padding: 0;
  border: 0;
  border-radius: var(--r);
  background: var(--panel);
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.desktop-rail-button:hover {
  background: var(--cell);
}

.desktop-rail-button[aria-pressed="true"] {
  background: var(--acc);
  color: var(--on);
}

.desktop-rail-icon {
  flex: none;
  width: 3.8rem;
  height: 2.3rem;
  object-fit: contain;
}

/* These icons are white, so they turn black on the light background of the selected button. */
[aria-pressed="true"] .desktop-rail-icon--cards,
[aria-pressed="true"] .desktop-rail-icon--actions {
  filter: brightness(0);
}

/* This image has an opaque black background, which blending removes. */
.desktop-rail-icon--colonies {
  mix-blend-mode: screen;
}

[aria-pressed="true"] .desktop-rail-icon--colonies {
  filter: invert(1);
  mix-blend-mode: multiply;
}

.desktop-rail-shapes {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: .1rem .3rem;
}

.desktop-rail-shapes svg {
  width: 1.1rem;
  height: 1.1rem;
}
</style>
