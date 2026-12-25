<template>
  <div class="desktop-game">
    <h1 :title="game.name">{{ game.name }}</h1>
    <div :title="turn" data-test="turn">{{ turn }}</div>
    <div :title="deck" data-test="deck">{{ deck }}</div>
  </div>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {DesktopView} from '@/client/components/desktop/DesktopView';
import {$t, translateTextWithParams} from '@/client/directives/i18n';
import {PublicPlayerModel} from '@/common/models/PlayerModel';
import {Phase} from '@/common/Phase';

const props = defineProps<{
  playerView: DesktopView;
}>();

const game = computed(() => props.playerView.game);

/** The players the game waits for, in generation order. The same rules as in `ActionLabeler`. */
const deciding = computed((): ReadonlyArray<PublicPlayerModel> => {
  // Not `thisPlayer`, which isn't refreshed while everyone chooses at once.
  const players = props.playerView.players;
  switch (game.value.phase) {
  case Phase.DRAFTING: return players.filter((player) => player.needsToDraft);
  case Phase.RESEARCH: return players.filter((player) => player.needsToResearch);
  // The active player is stale during World Government Terraforming. The running timer shows who is deciding.
  case Phase.SOLAR: return players.filter((player) => player.timer.running);
  default: return players.filter((player) => player.isActive);
  }
});

/** Whose turn it is, or everyone still choosing when players choose at once. `undefined` when it is nobody's. */
const who = computed((): string | undefined => {
  if (deciding.value.length === 0) {
    return undefined;
  }
  const isThisPlayer = (player: PublicPlayerModel) => player.color === props.playerView.thisPlayer?.color;
  const names = deciding.value.map((player) => isThisPlayer(player) ? $t('you') : player.name).join(', ');
  switch (game.value.phase) {
  case Phase.DRAFTING: return `${$t('choosing a card')}: ${names}`;
  case Phase.RESEARCH: return `${$t('researching')}: ${names}`;
  default: return deciding.value.some(isThisPlayer) ? $t('your turn') : `${$t('playing')}: ${names}`;
  }
});

const turn = computed(() => {
  const generation = translateTextWithParams('Generation ${0}', [String(game.value.generation)]);
  return who.value === undefined ? generation : `${generation}, ${who.value}`;
});

const deck = computed(() => {
  const {deckSize, discardPileSize} = game.value;
  return translateTextWithParams('Deck ${0}, discarded ${1}', [String(deckSize), String(discardPileSize)]);
});
</script>

<style scoped>
.desktop-game {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: .15rem;
  max-width: 18rem;
  padding: .5rem 1rem .5rem .4rem;
  color: var(--mut);
  font-size: var(--t-s);
}

/* Long names must not push the other regions of the header away. */
.desktop-game > * {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.desktop-game h1 {
  color: var(--ink);
  font-size: var(--t-l);
}
</style>
