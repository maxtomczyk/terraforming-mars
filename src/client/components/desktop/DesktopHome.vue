<template>
  <div id="desktop-home" :class="{'desktop-home--plain': getPreferences().remove_background}">
    <header class="desktop-header">
      <div class="desktop-game-info"></div>
      <div class="desktop-parameters"></div>
      <div class="desktop-players"></div>
    </header>
    <main class="desktop-main">
      <div class="desktop-resources"></div>
      <div class="desktop-map">
        <div class="desktop-decision" role="status">
          <button v-if="decisionNeeded && visibleTab !== 'now'"
            type="button"
            class="desktop-decision-button"
            data-test="decision"
            @click="openTab('now')">{{ $t('Decision needed') }}</button>
        </div>
      </div>
      <SidePanel v-show="panelOpen" :tab="tab" @hide="panelOpen = false" @close="openTab('now')">
        <template #prompt>
          <WaitingFor :playerView="playerView" :waitingfor="playerView.waitingFor" :requestId="playerView.requestId" />
        </template>
      </SidePanel>
      <NavRail :tabs="tabs" :selected="visibleTab" @select="openTab" />
    </main>
    <footer class="desktop-footer">
      <div class="desktop-hand"></div>
      <div class="desktop-turn"></div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue';
import WaitingFor from '@/client/components/WaitingFor.vue';
import {ActionMenu} from '@/client/components/desktop/ActionMenu';
import NavRail from '@/client/components/desktop/NavRail.vue';
import {PanelTab} from '@/client/components/desktop/PanelTab';
import SidePanel from '@/client/components/desktop/SidePanel.vue';
import {setDocumentTitle} from '@/client/utils/documentTitle';
import {getPreferences} from '@/client/utils/PreferencesManager';
import {PlayerViewModel} from '@/common/models/PlayerModel';

/** Class on `html` that turns on the page-wide rules in `desktop.less`. */
const PAGE_CLASS = 'desktop-ui';

const props = defineProps<{
  playerView: PlayerViewModel;
}>();

const tab = ref<PanelTab>('now');
const panelOpen = ref(true);

/** The tab on screen. `undefined` while the panel is hidden. */
const visibleTab = computed(() => panelOpen.value ? tab.value : undefined);

const tabs = computed(() => {
  const {gameOptions, turmoil} = props.playerView.game;
  const all: ReadonlyArray<PanelTab> = ['now', 'cards', 'actions', 'colonies', 'politics', 'goals', 'players'];
  return all.filter((tab) => {
    switch (tab) {
    case 'colonies': return gameOptions.expansions.colonies;
    case 'politics': return turmoil !== undefined;
    default: return true;
    }
  });
});

/**
 * True when the game waits for this player to answer a prompt.
 *
 * The action menu does not count. It is there for the whole turn, and the player may look around first.
 */
const decisionNeeded = computed(() => {
  const waitingFor = props.playerView.waitingFor;
  return waitingFor !== undefined && !waitingFor.optional && ActionMenu.from(waitingFor) === undefined;
});

function openTab(newTab: PanelTab) {
  tab.value = newTab;
  panelOpen.value = true;
}

// The server gives every prompt its own `requestId`, so other updates leave the panel alone.
watch(() => decisionNeeded.value ? props.playerView.requestId : undefined, (requestId) => {
  if (requestId !== undefined) {
    openTab('now');
  }
});

onMounted(() => {
  document.documentElement.classList.add(PAGE_CLASS);
  setDocumentTitle(props.playerView.game.name);
});

onBeforeUnmount(() => {
  document.documentElement.classList.remove(PAGE_CLASS);
});
</script>

<style scoped>
/* The corner of the map next to the panel, so it is in sight on every tab and when the panel is hidden. */
.desktop-decision {
  position: absolute;
  z-index: 1;
  top: 0;
  right: 0;
}

.desktop-decision-button {
  min-height: var(--tap);
  padding: 0 1rem;
  border: 0;
  border-radius: 99px;
  background: var(--me);
  color: var(--on);
  font: inherit;
  cursor: pointer;
}
</style>
