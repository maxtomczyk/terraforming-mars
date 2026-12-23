<template>
  <div ref="root" class="desktop-menu" @keydown.esc="maybeCloseMenu">
    <button ref="button"
      type="button"
      class="desktop-menu-button"
      :aria-expanded="menuOpen"
      :aria-label="$t('Game menu')"
      :title="$t('Game menu')"
      data-test="menu"
      @click="menuOpen = !menuOpen">
      <img src="assets/sidebar/preferences_settings.png" alt="">
    </button>
    <div v-show="menuOpen" class="desktop-menu-items" data-test="menu-items">
      <button type="button" class="desktop-menu-item" data-test="open-preferences" @click="open('preferences')">{{ $t(TITLES.preferences) }}</button>
      <button type="button" class="desktop-menu-item" data-test="open-language" @click="open('language')">{{ $t(TITLES.language) }}</button>
      <a class="desktop-menu-item" href="help" target="_blank" data-test="help" @click="menuOpen = false">{{ $t('player aid') }}</a>
      <button type="button" class="desktop-menu-item" data-test="open-setup" @click="open('setup')">{{ $t(TITLES.setup) }}</button>
      <button type="button" class="desktop-menu-item" data-test="open-bug" @click="open('bug')">{{ $t('Report a bug') }}</button>
      <a class="desktop-menu-item"
        :href="'/spectator?id=' + game.spectatorId"
        target="_blank"
        rel="noopener noreferrer"
        data-test="spectator"
        @click="menuOpen = false">{{ $t('Spectator link') }}</a>
      <p class="desktop-menu-notice">{{ $t('Not affiliated with FryxGames, Asmodee Digital or Steam in any way.') }}</p>
    </div>

    <dialog ref="dialog"
      class="desktop-window"
      aria-labelledby="desktop-window-title"
      @cancel="onCancel"
      @close="openWindow = undefined">
      <div class="desktop-window-head">
        <h2 id="desktop-window-title">{{ $t(title) }}</h2>
        <button type="button"
          class="desktop-window-close"
          :aria-label="$t('Close')"
          :title="$t('Close')"
          data-test="close-window"
          @click="closeWindow">×</button>
      </div>
      <!--
        Always mounted, because it also applies the preferences to the page. The key gives it a fresh copy of the
        preferences for every window. It saves its whole copy, which would undo changes made elsewhere since.
      -->
      <PreferencesDialog v-show="openWindow === 'preferences'"
        :key="openWindow"
        :preferencesManager="PreferencesManager.INSTANCE"
        @okButtonClicked="closeWindow" />
      <LanguageSelectionDialog v-if="openWindow === 'language'" :preferencesManager="PreferencesManager.INSTANCE" />
      <InfoPanel v-if="openWindow === 'setup'"
        :gameOptions="game.gameOptions"
        :playerNumber="playerView.players.length"
        :lastSoloGeneration="game.lastSoloGeneration"
        :deckSize="game.deckSize"
        :discardPileSize="game.discardPileSize"
        :otherDeckSizes="game.otherDeckSizes"
        @close="closeWindow" />
    </dialog>
    <BugReportDialog v-if="openWindow === 'bug'" ref="bugReport" @close="openWindow = undefined" />
  </div>
</template>

<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, onMounted, ref} from 'vue';
import BugReportDialog from '@/client/components/BugReportDialog.vue';
import {showModal} from '@/client/components/HTMLDialogElementCompatibility';
import InfoPanel from '@/client/components/InfoPanel.vue';
import LanguageSelectionDialog from '@/client/components/LanguageSelectionDialog.vue';
import PreferencesDialog from '@/client/components/PreferencesDialog.vue';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {PlayerViewModel} from '@/common/models/PlayerModel';

type MenuWindow = 'preferences' | 'language' | 'setup' | 'bug';

/** Titles of the windows that share one dialog. The bug report has its own. */
const TITLES: Readonly<Record<Exclude<MenuWindow, 'bug'>, string>> = {
  preferences: 'Player Settings',
  language: 'Language',
  setup: 'Game Setup Details',
};

const props = defineProps<{
  playerView: PlayerViewModel;
}>();

const root = ref<HTMLElement>();
const button = ref<HTMLButtonElement>();
const dialog = ref<HTMLDialogElement>();
const bugReport = ref<InstanceType<typeof BugReportDialog>>();
const menuOpen = ref(false);
/** The window on screen. `undefined` when there is none. */
const openWindow = ref<MenuWindow | undefined>(undefined);

const game = computed(() => props.playerView.game);
const title = computed(() => {
  const name = openWindow.value;
  return name === undefined || name === 'bug' ? '' : TITLES[name];
});

async function open(name: MenuWindow) {
  menuOpen.value = false;
  // The browser returns focus here when the window closes. The menu item is hidden by then.
  button.value?.focus();
  openWindow.value = name;
  await nextTick();
  if (name === 'bug') {
    bugReport.value?.show();
  } else if (dialog.value !== undefined) {
    showModal(dialog.value);
  }
}

function closeWindow() {
  dialog.value?.close();
}

/**
 * Leaves Escape to `InfoPanel` while it is on screen.
 *
 * It closes the innermost popup first. The browser would close the whole window.
 */
function onCancel(event: Event) {
  if (openWindow.value === 'setup') {
    event.preventDefault();
  }
}

function maybeCloseMenu() {
  if (menuOpen.value) {
    menuOpen.value = false;
    button.value?.focus();
  }
}

function closeOnOutsideClick(event: MouseEvent) {
  if (event.target instanceof Node && root.value?.contains(event.target) === false) {
    menuOpen.value = false;
  }
}

onMounted(() => document.addEventListener('click', closeOnOutsideClick));
onBeforeUnmount(() => document.removeEventListener('click', closeOnOutsideClick));
</script>

<style scoped>
.desktop-menu {
  position: relative;
  padding: .25rem;
}

.desktop-menu-button {
  display: block;
  width: var(--tap);
  height: var(--tap);
  padding: .3rem;
  border: 0;
  border-radius: var(--r-s);
  background: none;
  cursor: pointer;
}

.desktop-menu-button:hover,
.desktop-menu-button[aria-expanded="true"] {
  background: var(--cell);
}

.desktop-menu-button img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

/* Above the regions below the header, whose old components use up to 10. */
.desktop-menu-items {
  position: absolute;
  z-index: 20;
  top: calc(100% + .3rem);
  left: 0;
  width: 18rem;
  padding: .5rem;
  border-radius: var(--r);
  background: var(--panel);
  box-shadow: 0 0 0 1px var(--acc), 0 1rem 3rem #000a;
}

.desktop-menu-item {
  display: block;
  box-sizing: border-box;
  width: 100%;
  min-height: var(--tap);
  padding: .7rem .8rem;
  border: 0;
  border-radius: var(--r-s);
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
}

/* The shared text for the player aid is lower case in some languages. */
.desktop-menu-item::first-letter {
  text-transform: uppercase;
}

.desktop-menu-item:hover {
  background: var(--cell);
}

.desktop-menu-notice {
  margin: .5rem 0 0;
  padding: .6rem .8rem .3rem;
  border-top: 1px solid var(--line);
  color: var(--mut);
  font-size: var(--t-s);
}

.desktop-window {
  position: fixed;
  inset: 0;
  box-sizing: border-box;
  width: fit-content;
  min-width: 24rem;
  max-width: calc(100vw - 2.5rem);
  height: fit-content;
  max-height: calc(100dvh - 2rem);
  margin: auto;
  padding: 1rem 1.3rem 1.3rem;
  overflow: auto;
  border: 0;
  border-radius: var(--r);
  background: var(--panel);
  color: var(--ink);
  box-shadow: 0 0 0 1px var(--line), 0 24px 80px #000a;
}

.desktop-window::backdrop {
  background: #1c0c1499;
}

.desktop-window-head {
  display: flex;
  align-items: center;
  gap: .3rem;
  min-height: var(--tap);
}

.desktop-window-head h2 {
  margin-right: auto;
  font-size: var(--t-l);
}

.desktop-window-close {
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

.desktop-window-close:hover {
  background: var(--cell);
}

/* In the old view these are black boxes that open next to the sidebar. Here the window is the box. */
.desktop-window :deep(.preferences-panel),
.desktop-window :deep(.info-panel) {
  display: block;
  position: static;
  max-height: none;
  padding: 0;
  overflow: visible;
  background: none;
  color: inherit;
}

/* Repeats the title of the window. */
.desktop-window :deep(.info-panel-title:first-child) {
  display: none;
}

/* The bug report is white, and the links on this screen take the color of the text around them. */
.desktop-menu :deep(.bug-dialog a) {
  color: blue;
}
</style>
