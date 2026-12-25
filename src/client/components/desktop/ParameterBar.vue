<template>
  <button ref="button"
    type="button"
    class="desktop-parameter-bar"
    aria-haspopup="dialog"
    :title="$t('Show all bonuses')"
    data-test="open-parameters"
    @click="dialog?.show()">
    <span v-for="parameter in parameters"
      :key="parameter.parameter"
      class="desktop-parameter"
      :data-test="parameter.parameter">
      <span class="desktop-parameter-label">
        <img :src="parameter.icon" alt="">
        <span class="desktop-parameter-text">
          <span class="desktop-parameter-name" data-test="name">{{ parameter.name }}</span>
          <span class="desktop-parameter-value" data-test="value">{{ parameter.current }}</span>
        </span>
      </span>
      <span class="desktop-parameter-track"
        :style="{'--n': parameter.steps, '--v': parameter.stepsReached}"
        data-test="track">
        <span v-if="parameter.nextBonusStep !== undefined"
          class="desktop-parameter-next"
          :style="{'--k': parameter.nextBonusStep}"
          data-test="next-step"></span>
      </span>
      <span class="desktop-parameter-caption" data-test="caption">{{ caption(parameter) }}</span>
    </span>
  </button>
  <!-- Browsers return focus only to a button that had it, and Safari doesn't focus a button on click. -->
  <ParametersDialog ref="dialog" :parameters="parameters" :hazards="hazards" @close="button?.focus()" />
</template>

<script setup lang="ts">
import {computed, ref} from 'vue';
import {AresHazards} from '@/client/components/desktop/AresHazards';
import {ParameterProgress} from '@/client/components/desktop/ParameterProgress';
import ParametersDialog from '@/client/components/desktop/ParametersDialog.vue';
import {GameModel} from '@/common/models/GameModel';

const props = defineProps<{
  game: GameModel;
}>();

const button = ref<HTMLButtonElement>();
const dialog = ref<InstanceType<typeof ParametersDialog>>();

const parameters = computed(() => ParameterProgress.forGame(props.game));
const hazards = computed(() => AresHazards.describe(props.game.aresData));

function caption(parameter: ParameterProgress): string {
  return parameter.nextBonus === undefined ? parameter.remainder : parameter.describe(parameter.nextBonus);
}
</script>

<style scoped>
.desktop-parameter-bar {
  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  border-radius: var(--r);
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.desktop-parameter {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: .3rem;
  min-width: 0;
  padding: .45rem .75rem;
}

.desktop-parameter + .desktop-parameter {
  border-left: 1px solid var(--line);
}

.desktop-parameter-label {
  display: flex;
  align-items: center;
  gap: .4rem;
  color: var(--mut);
  font-size: var(--t-s);
}

.desktop-parameter-label img {
  flex: none;
  width: var(--i-par);
  height: var(--i-par);
  object-fit: contain;
}

/*
 * With many players there is no room for both on one line. The value then goes below the name, next to the icon.
 *
 * Name and value take only the height of their letters, so that both and the gap are no higher than the icon.
 * Otherwise the whole header would grow.
 */
.desktop-parameter-text {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .6rem .4rem;
  min-width: 0;
}

/* Not a smaller line height, because a name of two lines would overlap itself. */
.desktop-parameter-name {
  margin-block: -.15em;
  line-height: 1;
}

.desktop-parameter-value {
  margin-left: auto;
  color: var(--ink);
  font-size: var(--t-l);
  line-height: .7;
  white-space: nowrap;
}

/* `--n` is the number of steps, `--v` the steps reached, and `--k` the position of the next bonus. */
.desktop-parameter-track {
  display: block;
  position: relative;
  height: .55rem;
  background:
    repeating-linear-gradient(90deg, transparent 0 calc(100% / var(--n) - 2px), var(--panel) 0 calc(100% / var(--n))),
    linear-gradient(var(--acc), var(--acc)) 0 0 / calc(var(--v) / var(--n) * 100%) 100% no-repeat,
    var(--line);
}

.desktop-parameter-next {
  position: absolute;
  inset: 0 auto 0 calc(var(--k) / var(--n) * 100%);
  width: calc(100% / var(--n) - 2px);
  background: var(--he);
}

.desktop-parameter-caption {
  font-size: var(--t-s);
  line-height: 1.1;
}

@media (max-width: 1180px) {
  .desktop-parameter-bar {
    --i-par: 1.6rem;
  }

  .desktop-parameter {
    padding-inline: .45rem;
  }
}
</style>
