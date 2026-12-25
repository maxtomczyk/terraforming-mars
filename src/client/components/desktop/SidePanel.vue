<template>
  <aside ref="root" class="desktop-panel" tabindex="-1" :aria-label="$t('Panel')">
    <div class="desktop-panel-head">
      <h2>{{ title ?? $t(PANEL_TAB_NAMES[tab]) }}</h2>
      <!-- A drawer has the whole width of the screen as it is. -->
      <button v-if="!drawer"
        type="button"
        class="desktop-panel-button"
        :aria-label="$t('Full width')"
        :aria-pressed="expanded"
        :title="$t('Full width')"
        data-test="expand"
        @click="emit('toggleExpanded')">
        <svg class="desktop-panel-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path :d="expanded ? 'M3 12h6M6 9l3 3-3 3M21 12h-6M18 9l-3 3 3 3' : 'M2 12h8M5 9l-3 3 3 3M22 12h-8M19 9l3 3-3 3'" />
        </svg>
      </button>
      <button v-if="tab === 'now' && !drawer"
        type="button"
        class="desktop-panel-button"
        :aria-label="$t('Hide panel')"
        :title="$t('Hide panel')"
        data-test="hide"
        @click="emit('hide')">»</button>
      <button v-else
        type="button"
        class="desktop-panel-button"
        :aria-label="$t('Close panel')"
        :title="$t('Close panel')"
        data-test="close"
        @click="drawer ? emit('hide') : emit('close')">×</button>
    </div>
    <!-- Only covered by the other tabs, never unmounted: `WaitingFor` polls the server from here. -->
    <div v-show="tab === 'now'"
      ref="promptBody"
      class="desktop-panel-body desktop-list"
      :class="{'desktop-list--more-before': promptCue.before, 'desktop-list--more-after': promptCue.after}"
      data-test="prompt">
      <slot name="prompt"></slot>
    </div>
    <!-- The key makes everything that is new on screen start at the top. -->
    <div v-if="tab !== 'now'"
      :key="title ?? tab"
      ref="contentBody"
      class="desktop-panel-body desktop-list"
      :class="{'desktop-list--more-before': contentCue.before, 'desktop-list--more-after': contentCue.after}"
      data-test="content">
      <slot></slot>
    </div>
  </aside>
</template>

<script setup lang="ts">
import {ref} from 'vue';
import {PANEL_TAB_NAMES, PanelTab} from '@/client/components/desktop/PanelTab';
import {useScrollCue} from '@/client/components/desktop/ScrollCue';

defineProps<{
  tab: PanelTab;
  /** The name of what replaces the usual contents of the tab, translated. */
  title?: string;
  /** True when the panel opens from the bottom of a phone screen. It then closes as a whole, from every tab. */
  drawer?: boolean;
  /** True when the panel has the map's place as well as its own. */
  expanded?: boolean;
}>();

const emit = defineEmits<{
  /** The player wants the panel wider, or back to its usual width. */
  toggleExpanded: [];
  /** The player wants the map to take the panel's place. */
  hide: [];
  /** The player is done with this tab and goes back to `now`. */
  close: [];
}>();

const root = ref<HTMLElement>();
const promptBody = ref<HTMLElement>();
const contentBody = ref<HTMLElement>();

const promptCue = useScrollCue(promptBody);
const contentCue = useScrollCue(contentBody);

/** Moves the focus to the panel as a whole. From there, Tab leads to its contents. */
function focus() {
  root.value?.focus();
}

defineExpose({focus});
</script>

<style scoped>
.desktop-panel {
  display: flex;
  flex-direction: column;
  gap: .45rem;
}

.desktop-panel-head {
  flex: none;
  display: flex;
  align-items: center;
  gap: .3rem;
  min-height: var(--tap);
}

.desktop-panel-head h2 {
  margin-right: auto;
  font-size: var(--t-l);
}

.desktop-panel-button {
  flex: none;
  width: var(--tap);
  height: var(--tap);
  padding: 0;
  border: 0;
  border-radius: var(--r-s);
  background: none;
  color: inherit;
  font: inherit;
  font-size: 1.5rem;
  line-height: 1;
  cursor: pointer;
}

.desktop-panel-button:hover {
  background: var(--cell);
}

.desktop-panel-icon {
  width: 1.5rem;
  height: 1.5rem;
  vertical-align: middle;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
}

.desktop-panel-body {
  flex: 1;
  /* Makes absolutely positioned descendants scroll along. */
  position: relative;
  min-height: 0;
  overflow: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--mut) transparent;
}
</style>
