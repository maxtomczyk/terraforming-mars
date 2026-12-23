<template>
  <div id="desktop-home" :class="{'desktop-home--plain': getPreferences().remove_background}">
    <header class="desktop-header">
      <div class="desktop-game-info"></div>
      <div class="desktop-parameters"></div>
      <div class="desktop-players"></div>
    </header>
    <main class="desktop-main">
      <div class="desktop-resources"></div>
      <div class="desktop-map"></div>
      <aside class="desktop-panel"></aside>
      <nav class="desktop-rail"></nav>
    </main>
    <footer class="desktop-footer">
      <div class="desktop-hand"></div>
      <div class="desktop-turn"></div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import {onBeforeUnmount, onMounted} from 'vue';
import {setDocumentTitle} from '@/client/utils/documentTitle';
import {getPreferences} from '@/client/utils/PreferencesManager';
import {PlayerViewModel} from '@/common/models/PlayerModel';

/** Class on `html` that turns on the page-wide rules in `desktop.less`. */
const PAGE_CLASS = 'desktop-ui';

const props = defineProps<{
  playerView: PlayerViewModel;
}>();

onMounted(() => {
  document.documentElement.classList.add(PAGE_CLASS);
  setDocumentTitle(props.playerView.game.name);
});

onBeforeUnmount(() => {
  document.documentElement.classList.remove(PAGE_CLASS);
});
</script>
