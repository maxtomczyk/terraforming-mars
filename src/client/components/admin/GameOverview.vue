<template>
  <!-- single item in GamesOverview -->
  <li class="game-overview">
    <span class="game-overview-status" :class="statusClass" v-i18n>{{ statusText }}</span>
    <a :href="'game?id='+id" class="game-id">{{ id }}</a>
    <template v-if="game !== undefined">
      <span class="game-overview-players">
        <a v-for="player in game.players" :key="player.color" class="player-name" target="blank" :href="'player?id=' + player.id">
          <PlayerShape :color="player.color" class="game-overview-shape" />{{ player.name }}
        </a>
      </span>
      <a target="blank" :href="'spectator?id=' + game.spectatorId" v-i18n class="spectator">Spectator</a>
    </template>
  </li>
</template>

<script lang="ts">
import {defineComponent} from 'vue';
import {SimpleGameModel} from '@/common/models/SimpleGameModel';
import {Phase} from '@/common/Phase';
import PlayerShape from '@/client/components/desktop/PlayerShape.vue';

type Status = 'loading' | 'error' | 'done';

export default defineComponent({
  name: 'GameOverview',
  components: {
    PlayerShape,
  },
  props: {
    status: {
      type: String as () => Status,
      required: true,
    },
    game: {
      type: Object as () => SimpleGameModel | undefined,
      default: undefined, // Until it has loaded.
    },
    id: {
      type: String,
      required: true,
    },
  },
  computed: {
    statusClass(): string {
      switch (this.status) {
      case 'loading':
        return 'status-loading';
      case 'error':
        return 'status-error';
      case 'done':
        if (this.isRunning) {
          return 'status-running';
        } else {
          return 'status-finished';
        }
      default:
        return '';
      }
    },
    statusText(): string {
      switch (this.status) {
      case 'loading':
        return 'Loading';
      case 'error':
        return 'Error';
      default:
        return this.isRunning ? 'In progress' : 'Finished';
      }
    },
    isRunning(): boolean {
      return this.game?.phase !== Phase.END;
    },
  },
});
</script>
