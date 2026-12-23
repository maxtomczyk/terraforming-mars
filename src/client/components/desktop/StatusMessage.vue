<template>
  <div class="status-message" role="status">
    <!-- Only the text comes and goes. Screen readers would miss a message that arrives with its live region. -->
    <span v-if="message !== undefined" class="status-message-text" data-test="message">{{ $t(message) }}</span>
  </div>
</template>

<script setup lang="ts">
import {computed, onBeforeUnmount, shallowRef, watch} from 'vue';
import {Message} from '@/common/logs/Message';

/** In ms. */
const EVENT_DURATION = 3500;

const props = defineProps<{
  /** What the player has to do. Stays, and covers any event. */
  prompt?: string | Message;
  /** What has just happened. Goes away by itself. A new object shows again, even with the same text. */
  event?: Message;
}>();

const currentEvent = shallowRef<Message>();
let timer: number | undefined;

const message = computed(() => props.prompt ?? currentEvent.value);

watch(() => props.event, (event) => {
  window.clearTimeout(timer);
  currentEvent.value = event;
  if (event !== undefined) {
    timer = window.setTimeout(() => {
      currentEvent.value = undefined;
    }, EVENT_DURATION);
  }
}, {immediate: true});

onBeforeUnmount(() => {
  window.clearTimeout(timer);
});
</script>

<style scoped>
.status-message-text {
  display: block;
  padding: .5rem 1rem;
  border-radius: 1.2rem;
  background: var(--ink);
  color: var(--panel);
}
</style>
