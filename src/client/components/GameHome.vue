<template>
  <div id="game-home" class="game-home-container">
    <section class="game-home-settings">
      <h2 v-i18n>Game settings</h2>
      <GameSetupDetail :gameOptions="game.gameOptions" :playerNumber="game.players.length" :lastSoloGeneration="game.lastSoloGeneration" />
      <PurgeWarning :expectedPurgeTimeMs="game.expectedPurgeTimeMs" />
    </section>

    <section class="game-home-invite">
      <h1 v-i18n>Invite players</h1>
      <p class="game-home-id"><HomeLink>Terraforming Mars</HomeLink>, <span v-i18n>game id:</span> <span>{{ gameId }}</span></p>
      <p v-i18n>Instructions: To start the game, separately copy and share the links with all players, and then click on your name.</p>
      <p v-i18n>Save this page in case you or one of your opponents loses a link.</p>
      <ul>
        <li v-for="(player, index) in game.players" :key="player.color" data-test="player">
          <PlayerShape :color="player.color" class="game-home-shape" />
          <a class="player-name" :href="getHref(player.id)">{{ player.name }}</a>
          <span class="turn-order" v-i18n>{{ getTurnOrder(index) }}</span>
          <AppButton :title="isPlayerUrlCopied(player.id) ? 'Copied!' : 'copy'" size="tiny" :aria-label="`${$t('copy')}: ${player.name}`" @click="copyUrl(player.id)" />
        </li>
        <li data-test="spectator">
          <span class="game-home-shape"></span>
          <a class="player-name" :href="getHref(game.spectatorId)" v-i18n>Spectator</a>
          <AppButton :title="isPlayerUrlCopied(game.spectatorId) ? 'Copied!' : 'copy'" size="tiny" :aria-label="`${$t('copy')}: ${$t('Spectator')}`" @click="copyUrl(game.spectatorId)" />
        </li>
      </ul>
    </section>
  </div>
</template>

<script lang="ts">

import {defineComponent} from 'vue';
import {SimpleGameModel} from '@/common/models/SimpleGameModel';
import AppButton from '@/client/components/common/AppButton.vue';
import PurgeWarning from '@/client/components/common/PurgeWarning.vue';
import HomeLink from '@/client/components/common/HomeLink.vue';
import PlayerShape from '@/client/components/desktop/PlayerShape.vue';
import GameSetupDetail from '@/client/components/GameSetupDetail.vue';
import {ParticipantId} from '@/common/Types';
import {setDocumentTitle} from '../utils/documentTitle';

// taken from https://stackoverflow.com/a/46215202/83336
// The solution to copying to the clipboard in this case is
// 1. create a dummy input
// 2. add the copied text as a value
// 3. select the input
// 4. execute document.execCommand('copy') which does the clipboard thing
// 5. remove the dummy input
function copyToClipboard(text: string): void {
  const input = document.createElement('input');
  input.setAttribute('value', text);
  document.body.appendChild(input);
  input.select();
  document.execCommand('copy');
  document.body.removeChild(input);
}
const DEFAULT_COPIED_PLAYER_ID = '-1';

export default defineComponent({
  name: 'GameHome',
  props: {
    game: {
      type: Object as () => SimpleGameModel,
      required: true,
    },
  },
  components: {
    HomeLink,
    AppButton,
    GameSetupDetail,
    PlayerShape,
    PurgeWarning,
  },

  data() {
    return {
      // Variable to keep the state for the current copied player id. Used to display message of which button and which player playable link is currently in the clipboard
      urlCopiedPlayerId: DEFAULT_COPIED_PLAYER_ID,
      previousViewport: '',
    };
  },
  computed: {
    gameId(): string {
      return this.game !== undefined ? this.game.id.toString() : 'n/a';
    },
  },
  methods: {
    getTurnOrder(index: number): string {
      if (index === 0) {
        return '1st';
      } else if (index === 1) {
        return '2nd';
      } else if (index === 2) {
        return '3rd';
      } else if (index > 2) {
        return `${index + 1}th`;
      } else {
        return 'n/a';
      }
    },
    setCopiedIdToDefault() {
      this.urlCopiedPlayerId = DEFAULT_COPIED_PLAYER_ID;
    },
    getHref(playerId: ParticipantId): string {
      if (playerId === this.game.spectatorId) {
        return `spectator?id=${playerId}`;
      }
      return `player?id=${playerId}`;
    },
    copyUrl(playerId: ParticipantId | undefined): void {
      if (playerId === undefined) {
        return;
      }
      // Get current location path without game?id=xxxxxxx
      const path = window.location.href.replace(/game\?id=.*/, '');
      copyToClipboard(path + this.getHref(playerId));
      this.urlCopiedPlayerId = playerId;
    },
    isPlayerUrlCopied(playerId: string): boolean {
      return playerId === this.urlCopiedPlayerId;
    },
  },
  mounted() {
    // Reset the copied player id after 3 seconds to hide the "copied" message
    setInterval(this.setCopiedIdToDefault, 3000);
    setDocumentTitle(this.game.name);
    // Set the viewport width to width=device-width on the create game form so mobile browsers use their actual CSS viewport width.
    // The current global viewport is width=1260, which prevents the create game form from using the device width on phones.
    // This is a temporary solution in order to make this edit scoped to the create game form.
    // TODO: Once responsiveness covers the whole project, this code should be removed and the tag in index.html should be updated directly.
    const viewport = document.querySelector('meta[name="viewport"]');
    if (viewport !== null) {
      this.previousViewport = viewport.getAttribute('content') ?? '';
      viewport.setAttribute(
        'content',
        'width=device-width, initial-scale=1, viewport-fit=cover',
      );
    }
  },
  beforeUnmount() {
    document
      .querySelector('meta[name="viewport"]')
      ?.setAttribute('content', this.previousViewport);
  },
});

</script>
