<template>
  <button type="button"
    class="desktop-player"
    :class="{'desktop-player--deciding': isDeciding, 'desktop-player--passed': hasPassed}"
    :style="{'--c': `var(--player-${player.color})`}"
    :title="description"
    :data-test="'player-' + player.color"
    @click="emit('select')">
    <span class="desktop-player-rating">
      <span v-if="isFirstPlayer" class="desktop-player-first" data-test="first">{{ $t('1st') }}</span>
      <svg viewBox="-9 -9 18 18" aria-hidden="true"><path :d="SHAPES[player.color]" fill-rule="evenodd" /></svg>
      <span data-test="rating">{{ player.terraformRating }}</span>
    </span>
    <span class="desktop-player-name" data-test="name">{{ name }}</span>
    <span v-if="showTimer || hasPassed" class="desktop-player-state">
      <svg v-if="hasPassed" viewBox="0 0 24 24" role="img" :aria-label="$t(STATES.passed)" data-test="passed">
        <path d="M4 4l11 8-11 8zM17 4h3v16h-3z" />
      </svg>
      <PlayerTimer v-if="showTimer" class="desktop-player-clock" :timer="player.timer" :live="player.timer.running" />
    </span>
  </button>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {ActionLabel} from '@/client/components/overview/ActionLabel';
import PlayerTimer from '@/client/components/overview/PlayerTimer.vue';
import {$t} from '@/client/directives/i18n';
import {Color} from '@/common/Color';
import {PublicPlayerModel} from '@/common/models/PlayerModel';

/** Outline for every color, so that color is not the only signal. They resemble `SYMBOL_FOR_COLOR`. */
const SHAPES: Readonly<Record<Color, string>> = {
  red: 'M0-7.5L7.5 6h-15z',
  blue: 'M-2.5-7.5h5v5h5v5h-5v5h-5v-5h-5v-5h5z',
  black: 'M0 7.5L7.5-6h-15z',
  yellow: 'M0-8L1.5-2.6 6.9-4 3 0 6.9 4 1.5 2.6 0 8-1.5 2.6-6.9 4-3 0-6.9-4-1.5-2.6z',
  green: 'M0-7.5L7.5 0 0 7.5-7.5 0z',
  purple: 'M-6.5 0a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0z',
  orange: 'M-6-6H6V6H-6z',
  pink: 'M0-8L8 0 0 8-8 0zM0-3.5L-3.5 0 0 3.5 3.5 0z',
  turquoise: 'M-7-4L-4-7 0-3 4-7 7-4 3 0 7 4 4 7 0 3-4 7-7 4-3 0z',
  clear: 'M-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0zM-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0z',
  // Not player colors.
  bronze: '',
  neutral: '',
};

/** What the player is doing, in words. Labels that say nothing are missing. */
const STATES = {
  'active': 'playing',
  'drafting': 'choosing a card',
  'researching': 'researching',
  'passed': 'passed for this generation',
  'next': 'plays next',
  'none': undefined,
  '': undefined,
} as const satisfies Record<ActionLabel, string | undefined>;

const props = defineProps<{
  player: PublicPlayerModel;
  actionLabel: ActionLabel;
  isThisPlayer: boolean;
  /** True for the player who starts this generation. */
  isFirstPlayer: boolean;
  showTimer: boolean;
}>();

const emit = defineEmits<{
  select: [];
}>();

const name = computed(() => props.isThisPlayer ? $t('You') : props.player.name);
const hasPassed = computed(() => props.actionLabel === 'passed');
/** True when the game waits for this player. */
const isDeciding = computed(() => ['active', 'drafting', 'researching'].includes(props.actionLabel));

const description = computed(() => {
  const state = STATES[props.actionLabel];
  const parts = [`${$t('TR')} ${props.player.terraformRating}`];
  if (props.isFirstPlayer) {
    parts.push($t('first player'));
  }
  if (state !== undefined) {
    parts.push($t(state));
  }
  return `${name.value}: ${parts.join(', ')}`;
});
</script>

<style scoped>
.desktop-player {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 5.2rem;
  max-width: 8rem;
  padding: .2rem .4rem;
  border: 0;
  border-radius: .55rem;
  background: none;
  color: inherit;
  font: inherit;
  font-size: var(--t-s);
  text-align: center;
  cursor: pointer;
}

.desktop-player:hover {
  background: var(--cell);
}

/* `--c` is the color of the player. */
.desktop-player--deciding {
  box-shadow: inset 0 0 0 2px var(--c);
}

.desktop-player--passed {
  color: var(--mut);
}

.desktop-player-rating {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: .3rem;
  font-size: var(--t-l);
}

.desktop-player-rating svg {
  flex: none;
  width: var(--i-own);
  height: var(--i-own);
  fill: var(--c);
  stroke: #1c0c14;
}

.desktop-player-first {
  color: var(--mc);
  font-size: var(--t-s);
}

/* Long names must not push the parameters away. */
.desktop-player-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.desktop-player-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: .3rem;
  color: var(--mut);
}

.desktop-player-state svg {
  flex: none;
  width: .9rem;
  height: .9rem;
  fill: var(--ink);
}

.desktop-player-clock {
  display: flex;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 1180px) {
  .desktop-player {
    min-width: 4.4rem;
    max-width: 5.2rem;
  }
}
</style>
