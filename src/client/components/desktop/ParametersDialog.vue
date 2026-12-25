<template>
  <dialog ref="dialog"
    class="desktop-window desktop-parameters-window"
    aria-labelledby="desktop-parameters-title"
    @close="emit('close')">
    <div class="desktop-window-head">
      <h2 id="desktop-parameters-title">{{ $t('Global Parameters') }}</h2>
      <button type="button"
        class="desktop-window-close"
        :aria-label="$t('Close')"
        :title="$t('Close')"
        data-test="close-parameters"
        @click="dialog?.close()">×</button>
    </div>
    <table>
      <thead>
        <tr>
          <th scope="col">{{ $t('Parameter') }}</th>
          <th scope="col">{{ $t('Now') }}</th>
          <th scope="col">{{ $t('Bonuses') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="parameter in parameters" :key="parameter.parameter" :data-test="parameter.parameter">
          <th scope="row"><img :src="parameter.icon" alt="">{{ parameter.name }}</th>
          <td class="desktop-parameters-value">{{ parameter.current }}</td>
          <td>
            <div v-for="bonus in parameter.bonuses"
              :key="bonus.value"
              :class="{'desktop-parameters-reached': parameter.isReached(bonus)}"
              data-test="line">{{ parameter.isReached(bonus) ? '✓ ' : '' }}{{ parameter.describe(bonus) }}</div>
            <div v-if="parameter.nextBonus === undefined" data-test="line">{{ parameter.remainder }}</div>
          </td>
        </tr>
      </tbody>
    </table>
    <section v-if="hazards.length > 0" class="desktop-parameters-hazards" data-test="hazards">
      <h3 class="desktop-row-title">{{ $t('Ares hazards') }}</h3>
      <div v-for="hazard in hazards" :key="hazard" data-test="hazard">{{ hazard }}</div>
    </section>
  </dialog>
</template>

<script setup lang="ts">
import {ref} from 'vue';
import {showModal} from '@/client/components/HTMLDialogElementCompatibility';
import {ParameterProgress} from '@/client/components/desktop/ParameterProgress';

defineProps<{
  parameters: ReadonlyArray<ParameterProgress>;
  /** What is still to come from the Ares hazards, one text each. Empty without Ares. */
  hazards: ReadonlyArray<string>;
}>();

const emit = defineEmits<{
  /** The window closed, with its button or with Escape. */
  close: [];
}>();

const dialog = ref<HTMLDialogElement>();

function show() {
  if (dialog.value !== undefined) {
    showModal(dialog.value);
  }
}

defineExpose({show});
</script>

<style scoped>
.desktop-parameters-window {
  width: min(50rem, 100vw - 2.5rem);
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  padding: .6rem .7rem;
  font-weight: 400;
  line-height: 1.45;
  text-align: left;
}

th:first-child {
  padding-left: 0;
}

thead th {
  padding-top: 0;
  padding-bottom: .2rem;
  color: var(--mut);
  font-size: var(--t-s);
}

tbody th,
.desktop-parameters-value {
  white-space: nowrap;
}

tbody img {
  width: 2.4rem;
  height: 2.4rem;
  margin-right: .6rem;
  object-fit: contain;
  vertical-align: middle;
}

.desktop-parameters-reached {
  color: var(--z);
}

.desktop-parameters-hazards {
  margin-top: .8rem;
  line-height: 1.45;
}
</style>
