<template>
  <dialog ref="dialog" class="desktop-window" aria-labelledby="desktop-shortcuts-title" data-test="shortcuts">
    <div class="desktop-window-head">
      <h2 id="desktop-shortcuts-title">{{ $t('Keyboard Shortcuts') }}</h2>
      <button type="button"
        class="desktop-window-close"
        :aria-label="$t('Close')"
        :title="$t('Close')"
        data-test="close-shortcuts"
        @click="dialog?.close()">×</button>
    </div>
    <dl>
      <div v-for="{keys, label} in shortcuts" :key="keys" data-test="shortcut">
        <dt><kbd>{{ keys }}</kbd></dt>
        <dd>{{ $t(label) }}</dd>
      </div>
    </dl>
  </dialog>
</template>

<script setup lang="ts">
import {computed, ref} from 'vue';
import {showModal} from '@/client/components/HTMLDialogElementCompatibility';
import {PanelTab} from '@/client/components/desktop/PanelTab';

const props = defineProps<{
  /** The tabs in this game, in the order of their number keys. */
  tabs: ReadonlyArray<PanelTab>;
}>();

const dialog = ref<HTMLDialogElement>();

/** The keys that `DesktopHome` handles. */
const shortcuts = computed((): ReadonlyArray<{keys: string, label: string}> => [
  {keys: 'A', label: 'Go to the map'},
  {keys: 'S', label: 'Open the players'},
  ...(props.tabs.includes('cards') ? [{keys: 'D', label: 'Go to the cards in hand'}] : []),
  ...(props.tabs.includes('colonies') ? [{keys: 'F', label: 'Open the colonies'}] : []),
  {keys: `1–${props.tabs.length}`, label: 'Open a panel, in the order of the buttons'},
  {keys: '?', label: 'Show this help'},
  {keys: 'Esc', label: 'Close a window'},
]);

function show() {
  if (dialog.value !== undefined) {
    showModal(dialog.value);
  }
}

defineExpose({show});
</script>

<style scoped>
dl {
  display: grid;
  gap: .5rem;
  margin: .5rem 0 0;
}

dl > div {
  display: flex;
  align-items: center;
  gap: .8rem;
}

dt {
  flex: none;
  width: 3.4rem;
}

dd {
  margin: 0;
}

kbd {
  display: inline-block;
  box-sizing: border-box;
  min-width: 2rem;
  padding: .25rem .5rem;
  border-radius: var(--r-s);
  background: var(--cell);
  box-shadow: inset 0 0 0 1px var(--line);
  color: inherit;
  font: inherit;
  text-align: center;
}
</style>
