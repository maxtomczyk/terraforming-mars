<template>
  <dialog ref="dialog" class="desktop-window desktop-search" aria-labelledby="desktop-search-title" data-test="search-for-life" @close="emit('close')">
    <div class="desktop-window-head">
      <h2 id="desktop-search-title">{{ $t(CardName.SEARCH_FOR_LIFE) }}</h2>
    </div>
    <p class="desktop-search-outcome" :class="{'desktop-search-outcome--found': result.found}" data-test="outcome">
      {{ $t(result.found ? 'Life found! The card gets a science resource.' : 'No life found.') }}
    </p>
    <p class="desktop-lead desktop-search-revealed" data-test="revealed">
      {{ translateTextWithParams('Revealed card: ${0}', [revealed.name]) }}
      <img v-for="(tag, index) in revealed.tags" :key="index" :src="`assets/tags/${tag}.png`" :alt="$t(tag)" :title="$t(tag)">
    </p>
    <button type="button" class="desktop-row-button desktop-search-close" data-test="close-search" @click="dialog?.close()">OK</button>
  </dialog>
</template>

<script setup lang="ts">
import {computed, onMounted, ref} from 'vue';
import {showModal} from '@/client/components/HTMLDialogElementCompatibility';
import {CardSummary} from '@/client/components/desktop/CardSummary';
import {SearchForLifeResult} from '@/client/components/desktop/SearchForLifeResult';
import {$t, translateTextWithParams} from '@/client/directives/i18n';
import {CardName} from '@/common/cards/CardName';

const props = defineProps<{
  result: SearchForLifeResult;
}>();

const emit = defineEmits<{
  close: [];
}>();

const dialog = ref<HTMLDialogElement>();

const revealed = computed(() => new CardSummary({name: props.result.revealed}));

onMounted(() => {
  if (dialog.value !== undefined) {
    showModal(dialog.value);
  }
});
</script>

<style scoped>
.desktop-search-outcome {
  font-size: var(--t-xl);
}

.desktop-search-outcome--found {
  color: var(--z);
}

.desktop-search-revealed {
  display: flex;
  align-items: center;
  gap: .4rem;
}

.desktop-search-revealed img {
  width: var(--i-tag);
  height: var(--i-tag);
}

.desktop-search-close {
  width: 100%;
  margin-top: .8rem;
}
</style>
