<template>
  <div class="desktop-played">
    <template v-for="group in groups" :key="group.key">
      <DynamicTitle v-if="group.title !== undefined" :title="group.title" :color="player.color" />
      <div v-for="{card, summary, status} in group.cards" :key="card.name" class="desktop-item" :data-test="card.name">
        <button type="button"
          class="desktop-row desktop-played-row"
          :aria-expanded="card.name === expanded"
          data-test="button"
          @click="expanded = card.name === expanded ? undefined : card.name">
          <span class="desktop-row-text">
            <span class="desktop-row-title">{{ summary.name }}</span>
            <span v-for="fact in factsOf(summary)" :key="fact" data-test="fact">{{ fact }}</span>
            <span v-if="status !== undefined" class="desktop-played-status" data-test="status">{{ $t(status) }}</span>
          </span>
          <img v-for="(tag, index) in summary.tags" :key="index" class="desktop-played-tag" :src="`assets/tags/${tag}.png`" alt="">
        </button>
        <div v-if="card.name === expanded" class="cardbox">
          <Card :card="card" :actionUsed="isCardActivated(card, player)" :cubeColor="player.color" />
        </div>
      </div>
    </template>
    <p v-if="played.length === 0" class="desktop-lead" data-test="empty">{{ $t('There are no cards of this kind.') }}</p>
    <template v-if="filter === 'all' && player.underworldData.tokens.length > 0">
      <DynamicTitle title="Claimed Underground Resource Tokens" :color="player.color" />
      <UndergroundTokens :underworldData="player.underworldData" />
    </template>
  </div>
</template>

<script setup lang="ts">
import {computed, ref} from 'vue';
import {getCard} from '@/client/cards/ClientCardManifest';
import Card from '@/client/components/card/Card.vue';
import DynamicTitle from '@/client/components/common/DynamicTitle.vue';
import {CardSummary} from '@/client/components/desktop/CardSummary';
import {PlayedCardFilter} from '@/client/components/desktop/PlayedCardFilter';
import UndergroundTokens from '@/client/components/underworld/UndergroundTokens.vue';
import {sortActiveCards} from '@/client/utils/ActiveCardsSortingOrder';
import {getCardsByType, isCardActivated} from '@/client/utils/CardUtils';
import {CardName} from '@/common/cards/CardName';
import {CardType} from '@/common/cards/CardType';
import {CardModel} from '@/common/models/CardModel';
import {PublicPlayerModel} from '@/common/models/PlayerModel';

type PlayedCard = {
  card: CardModel,
  summary: CardSummary,
  /** Why the card does nothing more for now, in English. */
  status: string | undefined,
};

const props = defineProps<{
  /** The player who played the cards. */
  player: PublicPlayerModel;
  filter: PlayedCardFilter;
}>();

/** The card that is shown in full. */
const expanded = ref<CardName>();

/** The tableau, with the cards that the player uses most first. */
const tableau = computed((): ReadonlyArray<CardModel> => {
  const cards = props.player.tableau;
  const projects = getCardsByType(cards, [CardType.ACTIVE, CardType.AUTOMATED, CardType.PRELUDE]);
  const isActive = (card: CardModel) => hasAction(card) || getCard(card.name)?.type === CardType.ACTIVE;
  return [
    ...getCardsByType(cards, [CardType.CORPORATION]),
    ...getCardsByType(cards, [CardType.CEO]),
    ...sortActiveCards(projects.filter(isActive)),
    ...projects.filter((card) => !isActive(card)),
    ...getCardsByType(cards, [CardType.EVENT]),
  ];
});

const played = computed((): ReadonlyArray<PlayedCard> => tableau.value
  .filter((card) => props.filter === 'all' || props.filter === filterOf(card))
  .map(toPlayedCard));

/** The lists of cards. `title` is in English. */
const groups = computed((): ReadonlyArray<{key: string, title?: string, cards: ReadonlyArray<PlayedCard>}> => {
  const robotCards = props.filter === 'all' ? props.player.selfReplicatingRobotsCards : [];
  return [
    {key: 'tableau', cards: played.value},
    {
      key: 'robots',
      title: robotCards.length > 0 ? 'Self-replicating Robots cards' : undefined,
      cards: robotCards.map(toPlayedCard),
    },
  ];
});

function hasAction(card: CardModel): boolean {
  return getCard(card.name)?.hasAction === true;
}

function filterOf(card: CardModel): PlayedCardFilter {
  if (getCard(card.name)?.type === CardType.EVENT) {
    return 'event';
  }
  return hasAction(card) ? 'action' : 'permanent';
}

function toPlayedCard(card: CardModel): PlayedCard {
  return {card, summary: new CardSummary(card), status: statusOf(card)};
}

function statusOf(card: CardModel): string | undefined {
  // Pharmacy Union, once it is turned face down.
  if (card.isDisabled === true) {
    return 'Out of use';
  }
  return props.player.actionsThisGeneration.includes(card.name) ? 'Already used in this generation' : undefined;
}

/** What still matters about a played card. What it did when it was played is only told if there is nothing else. */
function factsOf({kind, actionsAndEffects, description, resources}: CardSummary): ReadonlyArray<string> {
  const texts = actionsAndEffects.length > 0 ? actionsAndEffects : [description];
  return [kind, ...texts, resources].filter((text) => text !== undefined);
}
</script>

<style scoped>
.desktop-played {
  display: flex;
  flex-direction: column;
  gap: .35rem;
}

.desktop-played-row {
  width: 100%;
  border: 0;
  border-radius: var(--r);
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.desktop-played-row:hover {
  box-shadow: inset 0 0 0 2px var(--mut);
}

.desktop-played-row .desktop-row-text > * {
  display: block;
}

.desktop-played-status {
  color: var(--acc);
}

.desktop-played-tag {
  flex: none;
  width: var(--i-tab);
  height: var(--i-tab);
  margin-left: -.35rem;
  object-fit: contain;
}
</style>
