<template>
  <div id="desktop-home" :class="{'desktop-home--plain': getPreferences().remove_background, 'with-turmoil': game.turmoil !== undefined}">
    <header class="desktop-header">
      <div class="desktop-game-info">
        <GameMenu :playerView="playerView" />
        <GameInfoBox :playerView="playerView" />
      </div>
      <div class="desktop-parameters">
        <ParameterBar :game="game" />
      </div>
      <section class="desktop-players" :aria-label="$t('Players in turn order')">
        <PlayerChip v-for="(player, index) in playerView.players"
          :key="player.color"
          :player="player"
          :actionLabel="ActionLabeler.label(player, playerView)"
          :isThisPlayer="player.color === thisPlayer.color"
          :isFirstPlayer="index === 0"
          :showTimer="game.gameOptions.showTimers"
          @select="openTab('players')" />
      </section>
    </header>
    <main class="desktop-main">
      <div class="desktop-resources">
        <PlayerResources :player="thisPlayer" />
      </div>
      <div class="desktop-map">
        <!-- Never unmounted: `SelectSpace` looks up the spaces of these boards when its prompt appears. -->
        <div class="desktop-map-boards" data-test="map" @click.capture="maybeShowPrompt">
          <GameBoardView
            ref="gameBoard"
            :game="game"
            :tileView="tileView"
            :players="playerView.players"
            :boardsOnly="true"
            @toggleTileView="tileView = nextTileView(tileView)" />
        </div>
        <div class="desktop-decision" role="status">
          <button v-if="decisionNeeded && visibleTab !== 'now'"
            type="button"
            class="desktop-decision-button"
            data-test="decision"
            @click="openTab('now')">{{ $t('Decision needed') }}</button>
        </div>
      </div>
      <SidePanel v-show="panelOpen" :tab="tab" @hide="panelOpen = false" @close="openTab('now')">
        <template #prompt>
          <WaitingFor :playerView="playerView" :waitingfor="playerView.waitingFor" :requestId="playerView.requestId" />
          <div v-if="playerView.draftedCards.length > 0" data-test="drafted">
            <DynamicTitle title="Drafted cards" :color="thisPlayer.color" />
            <div v-for="card in playerView.draftedCards" :key="card.name" class="cardbox">
              <Card :card="card" />
            </div>
          </div>
        </template>
        <template v-if="tab === 'cards'">
          <DynamicTitle title="Played Cards" :color="thisPlayer.color" />
          <div v-for="card in playedCards.single" :key="card.name" class="cardbox">
            <Card :card="card" :actionUsed="isCardActivated(card, thisPlayer)" :cubeColor="thisPlayer.color" />
          </div>
          <StackedCards :cards="playedCards.automated" />
          <StackedCards :cards="playedCards.events" />
          <template v-if="thisPlayer.selfReplicatingRobotsCards.length > 0">
            <DynamicTitle title="Self-replicating Robots cards" :color="thisPlayer.color" />
            <div v-for="card in thisPlayer.selfReplicatingRobotsCards" :key="card.name" class="cardbox">
              <Card :card="card" />
            </div>
          </template>
          <template v-if="thisPlayer.underworldData.tokens.length > 0">
            <DynamicTitle title="Claimed Underground Resource Tokens" :color="thisPlayer.color" />
            <UndergroundTokens :underworldData="thisPlayer.underworldData" />
          </template>
        </template>
        <div v-else-if="tab === 'colonies'" class="desktop-colonies">
          <div v-for="player in playerView.players" :key="player.color" class="colonies-player-fleets">
            <div v-for="idx in range(Math.max(0, player.fleetSize - player.tradesThisGeneration))"
              :key="idx"
              :class="'colonies-fleet colonies-fleet-' + player.color"></div>
          </div>
          <Colony v-for="colony in game.colonies" :key="colony.name" :colony="colony" :active="colony.isActive" />
        </div>
        <div v-else-if="tab === 'politics'" class="desktop-wide">
          <Turmoil v-if="game.turmoil !== undefined" :turmoil="game.turmoil" />
        </div>
        <template v-else-if="tab === 'goals'">
          <Milestones :milestones="game.milestones" />
          <Awards :awards="game.awards" />
        </template>
        <template v-else-if="tab === 'players'">
          <LogPanel :viewModel="playerView" :step="game.step" @spaceClicked="gameBoard?.highlightSpace($event)" />
          <div class="desktop-wide">
            <PlayersOverview :playerView="playerView" />
          </div>
          <!-- `PlayerInfo` clicks the old sidebar's cards icon to show this player's own cards. -->
          <span class="sidebar-icon--cards" hidden @click="openTab('cards')"></span>
        </template>
      </SidePanel>
      <NavRail :tabs="tabs" :selected="visibleTab" @select="openTab" />
    </main>
    <footer class="desktop-footer">
      <section class="desktop-hand" aria-labelledby="desktop-hand-title">
        <div class="desktop-hand-head">
          <h2 id="desktop-hand-title">{{ $t('Cards In Hand') }}</h2>
          <span class="desktop-hand-count" data-test="hand-count">{{ cardsInHand.length }}</span>
          <CardSortButtons v-model:sortOrder="handSortOrder" />
          <button type="button"
            class="btn btn-tiny"
            :aria-expanded="handVisible"
            data-test="toggle-hand"
            @click="toggleHand">{{ $t(handVisible ? 'hide' : 'show') }}</button>
        </div>
        <SortableCards v-show="handVisible"
          v-model:sortOrder="handSortOrder"
          class="desktop-hand-cards"
          :playerId="playerView.id"
          :cards="cardsInHand" />
      </section>
      <div class="desktop-turn"></div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue';
import {getCard} from '@/client/cards/ClientCardManifest';
import Awards from '@/client/components/Awards.vue';
import CardSortButtons from '@/client/components/CardSortButtons.vue';
import GameBoardView from '@/client/components/GameBoardView.vue';
import Milestones from '@/client/components/Milestones.vue';
import SortableCards from '@/client/components/SortableCards.vue';
import StackedCards from '@/client/components/StackedCards.vue';
import WaitingFor from '@/client/components/WaitingFor.vue';
import {nextTileView, TileView} from '@/client/components/board/TileView';
import Card from '@/client/components/card/Card.vue';
import Colony from '@/client/components/colonies/Colony.vue';
import DynamicTitle from '@/client/components/common/DynamicTitle.vue';
import {ActionMenu} from '@/client/components/desktop/ActionMenu';
import GameInfoBox from '@/client/components/desktop/GameInfoBox.vue';
import GameMenu from '@/client/components/desktop/GameMenu.vue';
import NavRail from '@/client/components/desktop/NavRail.vue';
import {PanelTab} from '@/client/components/desktop/PanelTab';
import ParameterBar from '@/client/components/desktop/ParameterBar.vue';
import PlayerChip from '@/client/components/desktop/PlayerChip.vue';
import SidePanel from '@/client/components/desktop/SidePanel.vue';
import LogPanel from '@/client/components/logpanel/LogPanel.vue';
import {ActionLabeler} from '@/client/components/overview/ActionLabeler';
import PlayerResources from '@/client/components/overview/PlayerResources.vue';
import PlayersOverview from '@/client/components/overview/PlayersOverview.vue';
import Turmoil from '@/client/components/turmoil/Turmoil.vue';
import UndergroundTokens from '@/client/components/underworld/UndergroundTokens.vue';
import {sortActiveCards} from '@/client/utils/ActiveCardsSortingOrder';
import {getCardsByType, isCardActivated} from '@/client/utils/CardUtils';
import {setDocumentTitle} from '@/client/utils/documentTitle';
import {getPreferences, PreferencesManager} from '@/client/utils/PreferencesManager';
import {SortOrder} from '@/client/utils/SortOrder';
import {CardType} from '@/common/cards/CardType';
import {CardModel} from '@/common/models/CardModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {range} from '@/common/utils/utils';

/** Class on `html` that turns on the page-wide rules in `desktop.less`. */
const PAGE_CLASS = 'desktop-ui';

const props = defineProps<{
  playerView: PlayerViewModel;
}>();

const tab = ref<PanelTab>('now');
const panelOpen = ref(true);
const tileView = ref<TileView>('show');
/** Current sort order of the hand. `undefined` before the player picks one and after they reorder by hand. */
const handSortOrder = ref<SortOrder | undefined>(undefined);
const gameBoard = ref<InstanceType<typeof GameBoardView>>();

const game = computed(() => props.playerView.game);
const thisPlayer = computed(() => props.playerView.thisPlayer);
const handVisible = computed(() => !getPreferences().hide_hand);

const cardsInHand = computed((): Array<CardModel> => {
  const {preludeCardsInHand, ceoCardsInHand, cardsInHand} = props.playerView;
  return [...preludeCardsInHand, ...ceoCardsInHand, ...cardsInHand];
});

/** This player's tableau. Cards without an action or an ongoing effect are stacked. */
const playedCards = computed(() => {
  const tableau = thisPlayer.value.tableau;
  const projects = getCardsByType(tableau, [CardType.ACTIVE, CardType.AUTOMATED, CardType.PRELUDE]);
  const isActive = (card: CardModel) => {
    const clientCard = getCard(card.name);
    return clientCard?.type === CardType.ACTIVE || clientCard?.hasAction === true;
  };
  return {
    single: [
      ...getCardsByType(tableau, [CardType.CORPORATION]),
      ...getCardsByType(tableau, [CardType.CEO]),
      ...sortActiveCards(projects.filter(isActive)),
    ],
    automated: projects.filter((card) => !isActive(card)),
    events: getCardsByType(tableau, [CardType.EVENT]),
  };
});

/** The tab on screen. `undefined` while the panel is hidden. */
const visibleTab = computed(() => panelOpen.value ? tab.value : undefined);

const tabs = computed(() => {
  const {gameOptions, turmoil} = game.value;
  const all: ReadonlyArray<PanelTab> = ['now', 'cards', 'actions', 'colonies', 'politics', 'goals', 'players'];
  return all.filter((tab) => {
    switch (tab) {
    case 'colonies': return gameOptions.expansions.colonies;
    case 'politics': return turmoil !== undefined;
    default: return true;
    }
  });
});

/**
 * True when the game waits for this player to answer a prompt.
 *
 * The action menu does not count. It is there for the whole turn, and the player may look around first.
 */
const decisionNeeded = computed(() => {
  const waitingFor = props.playerView.waitingFor;
  return waitingFor !== undefined && !waitingFor.optional && ActionMenu.from(waitingFor) === undefined;
});

function openTab(newTab: PanelTab) {
  tab.value = newTab;
  panelOpen.value = true;
}

/**
 * Shows the prompt when the player clicks a space it offers.
 *
 * `SelectSpace` asks for confirmation in a modal dialog inside the prompt. If the prompt were out of sight, the
 * dialog would block the page without being visible.
 */
function maybeShowPrompt(event: MouseEvent) {
  const space = (event.target as Element).closest<HTMLElement>('.board-space-selectable');
  // `SelectSpace` sets `onclick` on the spaces it offers, and only on those.
  if (space?.onclick) {
    openTab('now');
  }
}

function toggleHand() {
  PreferencesManager.INSTANCE.set('hide_hand', handVisible.value);
}

// The server gives every prompt its own `requestId`, so other updates leave the panel alone.
watch(() => decisionNeeded.value ? props.playerView.requestId : undefined, (requestId) => {
  if (requestId !== undefined) {
    openTab('now');
  }
});

onMounted(() => {
  document.documentElement.classList.add(PAGE_CLASS);
  setDocumentTitle(props.playerView.game.name);
});

onBeforeUnmount(() => {
  document.documentElement.classList.remove(PAGE_CLASS);
});
</script>

<style scoped>
/*
 * The existing components have fixed sizes, made for a full page. Until they are replaced, the regions scroll, and
 * `zoom` shrinks what is much larger than its region.
 *
 * Scrolling regions are positioned so that absolutely positioned descendants scroll along.
 */
.desktop-map-boards {
  display: flex;
  flex-wrap: wrap;
  place-content: flex-start safe center;
  position: relative;
  isolation: isolate;
  height: 100%;
  overflow: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--mut) transparent;
}

.desktop-map-boards > :deep(*) {
  flex: none;
}

/* The corner of the map next to the panel, so it is in sight on every tab and when the panel is hidden. */
.desktop-decision {
  position: absolute;
  z-index: 1;
  top: 0;
  right: 0;
}

.desktop-decision-button {
  min-height: var(--tap);
  padding: 0 1rem;
  border: 0;
  border-radius: 99px;
  background: var(--me);
  color: var(--on);
  font: inherit;
  cursor: pointer;
}

.desktop-resources :deep(.resource-items-cont) {
  flex-direction: column;
  justify-content: center;
  gap: .4rem;
  height: 100%;
}

.desktop-resources :deep(.resource-item) {
  align-items: center;
  justify-content: space-between;
  margin-left: 0;
  padding: 6px 8px;
}

/* The arrow from energy to heat points sideways. */
.desktop-resources :deep(.resource-item--energy)::after {
  display: none;
}

.desktop-resources :deep(.resource-item-stock) {
  display: flex;
  align-items: center;
  gap: 6px;
}

/* The old layout has the amount below the icon, and lays these over the icon. */
.desktop-resources :deep(.shield-parent) {
  top: 0;
}

.desktop-resources :deep(.resource-icon--megacredit-value) {
  margin: 0 auto;
}

.desktop-wide {
  zoom: .55;
}

.desktop-colonies {
  zoom: .7;
}

.desktop-hand-head {
  display: flex;
  align-items: center;
  gap: .6rem;
  min-height: 2.1rem;
}

.desktop-hand-head h2 {
  font-size: 1.1rem;
}

.desktop-hand-count {
  margin-right: auto;
  padding: .15rem .7rem;
  border-radius: 99px;
  background: var(--acc);
  color: var(--on);
}

.desktop-hand-cards {
  position: relative;
  isolation: isolate;
  overflow: auto hidden;
  scrollbar-width: thin;
  scrollbar-color: var(--mut) transparent;
}

.desktop-hand-cards :deep(.sortable-cards) {
  display: flex;
  zoom: .65;
}

.desktop-hand-cards :deep(.sortable-cards > div) {
  flex: none;
}
</style>
