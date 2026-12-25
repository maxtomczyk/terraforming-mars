<template>
  <div id="desktop-setup" :class="{
    'desktop-setup--phone': isPhone,
    'desktop-setup--plain': getPreferences().remove_background,
    'with-turmoil': game.turmoil !== undefined,
  }">
    <header class="desktop-setup-header">
      <div class="desktop-game-info">
        <GameMenu :playerView="playerView" />
      </div>
      <h1>{{ $t('Prepare for the first generation') }}</h1>
      <button type="button" class="desktop-setup-link" data-test="to-details" @click="details?.scrollIntoView()">{{ $t('Game details') }}</button>
      <ol class="desktop-players" :aria-label="$t('Players in turn order')">
        <li v-for="player in playerView.players" :key="player.color" class="desktop-setup-player" data-test="player">
          <PlayerShape :color="player.color" />
          {{ player.color === playerView.thisPlayer.color ? $t('You') : player.name }}
        </li>
      </ol>
    </header>

    <main class="desktop-setup-main">
      <div :class="{'desktop-setup-panel': !isSelecting}">
        <WaitingFor :playerView="playerView" :waitingfor="playerView.waitingFor" :requestId="playerView.requestId" />
      </div>
      <section v-for="{title, cards} in cardGroups" :key="title" class="desktop-setup-panel" data-test="cards">
        <h2>{{ $t(title) }}</h2>
        <div class="desktop-setup-cards">
          <SetupCard v-for="card in cards" :key="card.name" :card="card" />
        </div>
      </section>
    </main>

    <!-- What the players look at while they choose. -->
    <section ref="details" class="desktop-setup-details" data-test="details">
      <h2>{{ $t('Game details') }}</h2>
      <div class="desktop-setup-boards">
        <GameBoardView
          :game="game"
          :tileView="tilesHidden ? 'hide' : 'show'"
          :players="playerView.players"
          :boardsOnly="true">
          <template #mars>
            <MarsMap v-model:tilesHidden="tilesHidden" class="desktop-setup-map" :game="game" :zoomable="isPhone" />
          </template>
        </GameBoardView>
      </div>
      <div class="desktop-setup-panels">
        <section v-if="playerView.players.length > 1" class="desktop-setup-panel">
          <h2>{{ $t('Goals') }}</h2>
          <GoalsPanel :playerView="playerView" />
        </section>
        <section v-if="game.colonies.length > 0" class="desktop-setup-panel">
          <h2>{{ $t('Colonies') }}</h2>
          <ColoniesPanel :playerView="playerView" />
        </section>
        <section v-if="game.turmoil !== undefined" class="desktop-setup-panel">
          <h2>{{ $t('Politics') }}</h2>
          <PoliticsPanel :playerView="playerView" :turmoil="game.turmoil" />
        </section>
      </div>
      <PurgeWarning :expectedPurgeTimeMs="game.expectedPurgeTimeMs" />
    </section>
  </div>
</template>

<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue';
import GameBoardView from '@/client/components/GameBoardView.vue';
import WaitingFor from '@/client/components/WaitingFor.vue';
import PurgeWarning from '@/client/components/common/PurgeWarning.vue';
import ColoniesPanel from '@/client/components/desktop/ColoniesPanel.vue';
import GameMenu from '@/client/components/desktop/GameMenu.vue';
import GoalsPanel from '@/client/components/desktop/GoalsPanel.vue';
import MarsMap from '@/client/components/desktop/MarsMap.vue';
import PlayerShape from '@/client/components/desktop/PlayerShape.vue';
import PoliticsPanel from '@/client/components/desktop/PoliticsPanel.vue';
import {useScreenLayout} from '@/client/components/desktop/ScreenLayout';
import SetupCard from '@/client/components/desktop/SetupCard.vue';
import {getPreferences} from '@/client/utils/PreferencesManager';
import {CardModel} from '@/common/models/CardModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {Phase} from '@/common/Phase';

/** Class on `html` that turns on the page-wide rules in `desktop.less`. */
const PAGE_CLASS = 'desktop-ui';
/** Class on `html` that turns on the page-wide rules in `desktop_phone.less`. */
const PHONE_PAGE_CLASS = 'desktop-ui--phone';

/** The game until the player has a corporation: the initial draft, the choice of the first cards, and the wait after it. */
const props = defineProps<{
  playerView: PlayerViewModel;
}>();

const {isPhone} = useScreenLayout();
const details = ref<HTMLElement>();
/** True while the map shows the bonuses under the tiles. */
const tilesHidden = ref(false);

const game = computed(() => props.playerView.game);

/** True while the player chooses the first cards. That form has its own panels. */
const isSelecting = computed(() => props.playerView.waitingFor?.type === 'initialCards');

/** The cards that the player has so far. `title` is in English. */
const cardGroups = computed((): ReadonlyArray<{title: string, cards: ReadonlyArray<CardModel>}> => {
  const view = props.playerView;
  const isDrafting = game.value.phase === Phase.INITIALDRAFTING && game.value.gameOptions.initialDraftVariant;
  const hasChosen = view.pickedCorporationCard.length === 1;
  return [
    {title: 'Drafted cards', cards: view.draftedCards},
    {
      title: 'Dealt cards',
      cards: isDrafting ? [...view.dealtCorporationCards, ...view.dealtPreludeCards, ...view.dealtCeoCards, ...view.dealtProjectCards] : [],
    },
    {
      title: 'Your selected cards:',
      cards: hasChosen ? [...view.pickedCorporationCard, ...view.preludeCardsInHand, ...view.ceoCardsInHand, ...view.cardsInHand] : [],
    },
  ].filter(({cards}) => cards.length > 0);
});

onMounted(() => {
  document.documentElement.classList.add(PAGE_CLASS);
  watch(isPhone, (isPhone) => document.documentElement.classList.toggle(PHONE_PAGE_CLASS, isPhone), {immediate: true});
});
onBeforeUnmount(() => document.documentElement.classList.remove(PAGE_CLASS, PHONE_PAGE_CLASS));
</script>

<style scoped>
#desktop-setup {
  box-sizing: border-box;
  /* As the game screen: a smaller window scrolls sideways. */
  min-width: 1024px;
  min-height: 100dvh;
  padding: 1rem 2rem 1.5rem;
  background: #6d3036 url(/assets/board/mars-landscape.svg) center / cover fixed;
}

#desktop-setup.desktop-setup--plain {
  background: #222;
}

.desktop-setup-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  /* The windows of the menu open over the cards. */
  position: relative;
  z-index: 3;
  margin-bottom: .9rem;
}

.desktop-setup-header h1 {
  margin-right: auto;
  font-size: 2.1rem;
  line-height: 1.1;
}

.desktop-setup-link {
  min-height: var(--tap);
  padding: 0 1rem;
  border: 0;
  border-radius: var(--r-s);
  background: var(--panel);
  box-shadow: inset 0 0 0 1px var(--line);
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.desktop-setup-link:hover {
  background: var(--cell);
}

.desktop-setup-header .desktop-players {
  gap: 1rem;
  margin: 0;
  padding: .7rem 1rem;
  list-style: none;
}

.desktop-setup-player {
  display: flex;
  align-items: center;
  gap: .4rem;
  margin: 0;
}

.desktop-setup-player svg {
  width: var(--i-own);
  height: var(--i-own);
}

.desktop-setup-main {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.desktop-setup-panel {
  box-sizing: border-box;
  min-width: 0;
  padding: 1rem;
  border-radius: .9rem;
  background: var(--panel);
}

.desktop-setup-panel > h2 {
  margin-bottom: .8rem;
  font-size: var(--t-l);
}

.desktop-setup-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
  gap: .7rem;
}

.desktop-setup-details {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding-top: 2rem;
}

.desktop-setup-details > h2 {
  font-size: var(--t-xl);
}

.desktop-setup-boards {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 1rem;
}

.desktop-setup-map {
  width: 100%;
  height: 40rem;
}

.desktop-setup-panels {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(22rem, 1fr));
  align-items: start;
  gap: 1rem;
}
</style>
