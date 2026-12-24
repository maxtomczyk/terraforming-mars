<template>
  <div class="desktop-log">
    <div class="desktop-sections desktop-list-head" role="group" :aria-label="$t('Generation')">
      <button v-for="generation in current"
        :key="generation"
        type="button"
        class="desktop-section"
        :aria-pressed="generation === selected"
        :aria-label="translateTextWithParams('Generation ${0}', [String(generation)])"
        :data-test="`generation-${generation}`"
        @click="select(generation)">{{ generation }}</button>
    </div>
    <p v-if="messages === undefined" class="desktop-lead" data-test="missing">{{ $t('The log is not here yet.') }}</p>
    <ul v-else class="desktop-log-list">
      <template v-for="{message, index} in messages" :key="index">
        <LogMessageComponent :message="message"
          :viewModel="playerView"
          @click="opened = opened === index ? undefined : index"
          @spaceClicked="emit('spaceClicked', $event)" />
        <li v-if="index === opened" class="desktop-log-cards">
          <CardPanel :message="message" :players="playerView.players" @hide="opened = undefined" />
        </li>
      </template>
    </ul>
  </div>
</template>

<script setup lang="ts">
import {computed, ref} from 'vue';
import {GameLogStore} from '@/client/components/desktop/GameLogStore';
import CardPanel from '@/client/components/logpanel/CardPanel.vue';
import LogMessageComponent from '@/client/components/logpanel/LogMessageComponent.vue';
import {translateTextWithParams} from '@/client/directives/i18n';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {SpaceId} from '@/common/Types';

const props = defineProps<{
  playerView: PlayerViewModel;
  log: GameLogStore;
}>();

const emit = defineEmits<{
  /** The player wants to see a space that the log mentions. */
  spaceClicked: [spaceId: SpaceId];
}>();

/** The earlier generation on screen. `undefined` while the list follows the current one. */
const earlier = ref<number>();
/** The position in the log of the message whose cards are on screen. The log only grows at the end. */
const opened = ref<number>();

const current = computed(() => props.playerView.game.generation);
const selected = computed(() => earlier.value ?? current.value);

/** Newest first. `undefined` until the log arrives. */
const messages = computed(() => props.log.get(selected.value)?.map((message, index) => ({message, index})).reverse());

function select(generation: number) {
  earlier.value = generation === current.value ? undefined : generation;
  opened.value = undefined;
  props.log.load(generation);
}
</script>

<style scoped>
.desktop-log .desktop-section {
  min-width: var(--tap);
}

.desktop-log-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.desktop-log-list > li {
  margin: 0;
  padding: .35rem 0;
  border-top: 1px solid var(--line);
  line-height: 1.7;
}

.desktop-log-list > .desktop-log-cards {
  padding: 0;
  border: 0;
}
</style>
