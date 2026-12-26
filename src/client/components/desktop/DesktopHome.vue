<template>
  <div id="desktop-home" :class="{
    'desktop-home--plain': getPreferences().remove_background,
    'desktop-home--phone': isPhone,
    'desktop-home--expanded': isExpanded,
    'with-turmoil': game.turmoil !== undefined,
  }">
    <DustBackground v-if="!getPreferences().remove_background" :greening="Greening.forGame(game)" />
    <!-- The 3D map draws its planet here, behind all panels. -->
    <div ref="backdrop" class="desktop-backdrop" aria-hidden="true"></div>
    <header class="desktop-header">
      <div class="desktop-game-info">
        <GameMenu :playerView="playerView" />
        <GameInfoBox :playerView="playerView" />
        <span v-if="ownView === undefined" class="desktop-spectator" data-test="spectator-badge">{{ $t('Spectator') }}</span>
      </div>
      <TurnBox v-if="isPhone && ownView !== undefined" :playerView="ownView" :compact="false" @respond="respond" />
      <div class="desktop-parameters">
        <ParameterBar :game="game" />
      </div>
      <section class="desktop-players" :aria-label="$t('Players in turn order')">
        <PlayerChip v-for="(player, index) in playerView.players"
          :key="player.color"
          :player="player"
          :actionLabel="ActionLabeler.label(player, playerView)"
          :isThisPlayer="player.color === playerView.thisPlayer?.color"
          :isFirstPlayer="index === 0"
          :showTimer="game.gameOptions.showTimers"
          @select="openTab('players')" />
      </section>
    </header>
    <main class="desktop-main">
      <div v-if="ownView !== undefined" class="desktop-resources">
        <ResourceColumn :player="ownView.thisPlayer" />
      </div>
      <div class="desktop-map">
        <!-- Never unmounted: `SelectSpace` looks up the spaces of the Moon board when its prompt appears. -->
        <div class="desktop-map-boards" data-test="map" @click.capture="maybeShowPrompt" @keydown.enter.space.capture="maybeShowPrompt">
          <GameBoardView
            ref="gameBoard"
            :game="game"
            :tileView="tilesHidden ? 'hide' : 'show'"
            :players="playerView.players"
            :boardsOnly="true">
            <template #mars>
              <!-- The id is where links to the map scroll to. -->
              <MarsMap
                id="shortkey-board"
                ref="marsMap"
                v-model:tilesHidden="tilesHidden"
                :game="game"
                :selectableSpaces="mapSelection.spaces"
                :selectedSpace="mapSelection.selected"
                :prompt="isPlacingOnPhone ? undefined : mapSelection.title"
                :zoomable="isPhone"
                :backdrop="backdrop"
                @select="selectSpace" />
            </template>
          </GameBoardView>
        </div>
        <div class="desktop-decision" role="status">
          <template v-if="isPlacingOnPhone">
            <span class="desktop-placing" data-test="placing">{{ $t(mapSelection.title ?? 'Choose a space on the map') }}</span>
            <button v-if="isMenuOpen"
              type="button"
              class="desktop-placing-cancel"
              data-test="cancel-placing"
              @click="cancelPlacing">{{ $t('Cancel') }}</button>
          </template>
          <button v-else-if="decisionNeeded && visibleTab !== 'now'"
            type="button"
            class="desktop-decision-button"
            data-test="decision"
            @click="showDecision">{{ $t('Decision needed') }}</button>
        </div>
      </div>
      <!-- A closed drawer is only invisible, because the windows of its prompts have to show without it. -->
      <SidePanel v-show="panelOpen || isPhone"
        ref="sidePanel"
        :class="{
          'desktop-drawer': isPhone,
          'desktop-drawer--closed': isPhone && !panelOpen,
          'desktop-drawer--still': !getPreferences().desktop_animations,
        }"
        :tab="tab"
        :title="selectedTitle"
        :drawer="isPhone"
        :expanded="isExpanded"
        @toggleExpanded="wantsExpanded = !isExpanded"
        @hide="hidePanel"
        @close="openTab('now')">
        <template #prompt>
          <!-- A spectator has nothing to answer, but this also polls the server. -->
          <WaitingFor v-show="ownView !== undefined"
            ref="prompt"
            :playerView="playerView"
            :waitingfor="playerView.waitingFor"
            :requestId="playerView.requestId"
            :hideInput="isMenuOpen || buyPrompt !== undefined" />
          <!-- The window can be closed without an answer. -->
          <div v-if="buyPrompt !== undefined" class="desktop-item desktop-row" data-test="reopen-buy">
            <img class="desktop-row-icon" src="assets/resources/card.png" alt="">
            <div class="desktop-row-text">
              <h3 class="desktop-row-title">{{ $t('Choose the cards to buy') }}</h3>
              <div>{{ $t('Your choice is not sent yet.') }}</div>
            </div>
            <button type="button" class="desktop-row-button" data-test="button" @click="buyCards?.show()">{{ $t('Choose cards') }}</button>
          </div>
          <NowPanel v-if="!decisionNeeded"
            :playerView="playerView"
            :log="log"
            @respond="respond"
            @open="openTab"
            @spaceClicked="highlightSpace" />
          <div v-if="ownView !== undefined && ownView.draftedCards.length > 0" data-test="drafted">
            <DynamicTitle title="Drafted cards" :color="ownView.thisPlayer.color" />
            <div v-for="card in ownView.draftedCards" :key="card.name" class="cardbox">
              <Card :card="card" />
            </div>
          </div>
        </template>
        <CardDetailPanel v-if="ownView !== undefined && selectedCard !== undefined"
          :key="selectedCard.name"
          :playerView="ownView"
          :card="selectedCard"
          @respond="respond" />
        <CardsPanel v-else-if="ownView !== undefined && handOrder !== undefined && tab === 'cards'"
          :playerView="ownView"
          :cards="cardsInHand"
          :order="handOrder"
          @select="toggleCard" />
        <ActionsPanel v-else-if="ownView !== undefined && tab === 'actions'" :playerView="ownView" :start="start" @respond="respond" />
        <ColoniesPanel v-else-if="tab === 'colonies'" :playerView="playerView" @respond="respond" />
        <PoliticsPanel v-else-if="tab === 'politics' && game.turmoil !== undefined"
          :playerView="playerView"
          :turmoil="game.turmoil"
          @respond="respond" />
        <GoalsPanel v-else-if="tab === 'goals'" :playerView="playerView" @respond="respond" />
        <PlayersPanel v-else-if="tab === 'players'" :playerView="playerView" :log="log" :start="start" @spaceClicked="highlightSpace" />
      </SidePanel>
      <NavRail ref="navRail" :playerView="playerView" :tabs="tabs" :selected="visibleTab" @select="selectTab" />
    </main>
    <footer v-if="ownView !== undefined && handOrder !== undefined" v-show="handVisible" class="desktop-footer">
      <HandBar ref="handBar"
        :playerView="ownView"
        :cards="cardsInHand"
        :order="handOrder"
        :selected="selectedCard?.name"
        :alwaysFolded="isShortPhone"
        @select="toggleCard" />
      <TurnBox v-if="!isPhone" :playerView="ownView" :compact="getPreferences().hide_hand" @respond="respond" />
    </footer>
    <!-- The server gives every prompt its own `requestId`, so other updates leave the choice alone. -->
    <BuyCardsDialog v-if="ownView !== undefined && buyPrompt !== undefined"
      :key="playerView.requestId"
      ref="buyCards"
      :playerView="ownView"
      :prompt="buyPrompt"
      @close="maybeRecoverFocus"
      @respond="respond" />
    <SearchForLifeDialog v-if="shownSearch !== undefined"
      :key="shownSearch.index"
      :result="shownSearch"
      @close="closeSearch" />
    <ShortcutsDialog ref="shortcuts" :tabs="tabs" />
  </div>
</template>

<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, onMounted, provide, ref, watch} from 'vue';
import {DesktopView, isPlayerView} from '@/client/components/desktop/DesktopView';
import GameBoardView from '@/client/components/GameBoardView.vue';
import {KeyboardNavigation} from '@/client/components/KeyboardNavigation';
import WaitingFor from '@/client/components/WaitingFor.vue';
import Card from '@/client/components/card/Card.vue';
import DynamicTitle from '@/client/components/common/DynamicTitle.vue';
import {ActionMenu} from '@/client/components/desktop/ActionMenu';
import ActionsPanel from '@/client/components/desktop/ActionsPanel.vue';
import BuyCardsDialog from '@/client/components/desktop/BuyCardsDialog.vue';
import {BuyPrompt} from '@/client/components/desktop/BuyPrompt';
import CardDetailPanel from '@/client/components/desktop/CardDetailPanel.vue';
import CardsPanel from '@/client/components/desktop/CardsPanel.vue';
import {CardSummary} from '@/client/components/desktop/CardSummary';
import ColoniesPanel from '@/client/components/desktop/ColoniesPanel.vue';
import DustBackground from '@/client/components/desktop/DustBackground.vue';
import GameInfoBox from '@/client/components/desktop/GameInfoBox.vue';
import {GameLogStore} from '@/client/components/desktop/GameLogStore';
import GameMenu from '@/client/components/desktop/GameMenu.vue';
import GoalsPanel from '@/client/components/desktop/GoalsPanel.vue';
import {Greening} from '@/client/components/desktop/Greening';
import HandBar from '@/client/components/desktop/HandBar.vue';
import {HandOrder} from '@/client/components/desktop/HandOrder';
import {MapSelection} from '@/client/components/desktop/MapSelection';
import MarsMap from '@/client/components/desktop/MarsMap.vue';
import NavRail from '@/client/components/desktop/NavRail.vue';
import NowPanel from '@/client/components/desktop/NowPanel.vue';
import {PanelStart, PanelTab} from '@/client/components/desktop/PanelTab';
import ParameterBar from '@/client/components/desktop/ParameterBar.vue';
import PlayerChip from '@/client/components/desktop/PlayerChip.vue';
import PlayersPanel from '@/client/components/desktop/PlayersPanel.vue';
import PoliticsPanel from '@/client/components/desktop/PoliticsPanel.vue';
import ResourceColumn from '@/client/components/desktop/ResourceColumn.vue';
import {useScreenLayout} from '@/client/components/desktop/ScreenLayout';
import SearchForLifeDialog from '@/client/components/desktop/SearchForLifeDialog.vue';
import {lastSearchForLife, SearchForLifeResult} from '@/client/components/desktop/SearchForLifeResult';
import ShortcutsDialog from '@/client/components/desktop/ShortcutsDialog.vue';
import SidePanel from '@/client/components/desktop/SidePanel.vue';
import TurnBox from '@/client/components/desktop/TurnBox.vue';
import {ActionLabeler} from '@/client/components/overview/ActionLabeler';
import {gameDocumentTitle} from '@/client/utils/documentTitle';
import {getPreferences} from '@/client/utils/PreferencesManager';
import {CardName} from '@/common/cards/CardName';
import {InputResponse} from '@/common/inputs/InputResponse';
import {CardModel} from '@/common/models/CardModel';
import {SpaceId} from '@/common/Types';

/** Class on `html` that turns on the page-wide rules in `desktop.less`. */
const PAGE_CLASS = 'desktop-ui';
/** The same for `desktop_phone.less`. */
const PHONE_PAGE_CLASS = 'desktop-ui--phone';
/** Selector of the elements that use the keys themselves. */
const FIELDS = 'input, select, textarea';
/** Selector of what can't keep the focus: what is disabled, hidden by `v-show`, or in a closed drawer. */
const OUT_OF_USE = ':disabled, [style*="display: none"], [style*="display: none"] *, .desktop-drawer--closed, .desktop-drawer--closed *';
/** Selector of the windows on screen: those of this screen, and the popups of the existing components. */
const OPEN_WINDOWS = 'dialog[open], .popup-outer';

/** The game screen of a player, and of a spectator, who sees the same without anything to do. */
const props = defineProps<{
  playerView: DesktopView;
}>();

/** The view of a player, with their secrets. `undefined` for a spectator. */
const ownView = computed(() => isPlayerView(props.playerView) ? props.playerView : undefined);

const {isPhone, isShortPhone} = useScreenLayout();

/** A spectator has little to see in `now`, and starts with everyone's results. */
const tab = ref<PanelTab>(ownView.value === undefined ? 'players' : 'now');
/** The part of the tab that a shortcut opened. `undefined` when the tab starts as usual. */
const start = ref<PanelStart>();
/** On a phone, the panel is a drawer that starts closed, so that the map and the hand are in sight. */
const panelOpen = ref(!isPhone.value);
/** True when the player asked for a panel of full width. */
const wantsExpanded = ref(false);
/** The card in the hand that the player chose, only while its tab is open. It may have left the hand since. */
const selectedName = ref<CardName>();
/** True while the boards show the bonuses under the tiles. */
const tilesHidden = ref(false);
const gameBoard = ref<InstanceType<typeof GameBoardView>>();
const backdrop = ref<HTMLElement>();
const marsMap = ref<InstanceType<typeof MarsMap>>();
const prompt = ref<InstanceType<typeof WaitingFor>>();
const buyCards = ref<InstanceType<typeof BuyCardsDialog>>();
const sidePanel = ref<InstanceType<typeof SidePanel>>();
const navRail = ref<InstanceType<typeof NavRail>>();
const handBar = ref<InstanceType<typeof HandBar>>();
const shortcuts = ref<InstanceType<typeof ShortcutsDialog>>();

const handOrder = ownView.value === undefined ? undefined : new HandOrder(ownView.value.id);
const log = new GameLogStore(props.playerView.id);

const mapSelection = new MapSelection();
provide(MapSelection.KEY, mapSelection);

const game = computed(() => props.playerView.game);

const cardsInHand = computed((): Array<CardModel> => {
  if (ownView.value === undefined) {
    return [];
  }
  const {preludeCardsInHand, ceoCardsInHand, cardsInHand} = ownView.value;
  return [...preludeCardsInHand, ...ceoCardsInHand, ...cardsInHand];
});

/** The card whose details replace the lists of cards. `undefined` when none is chosen, or when it left the hand. */
const selectedCard = computed(() => cardsInHand.value.find((card) => card.name === selectedName.value));
const selectedTitle = computed(() => selectedCard.value === undefined ? undefined : new CardSummary(selectedCard.value).name);

/** The tab on screen. `undefined` while the panel is hidden. */
const visibleTab = computed(() => panelOpen.value ? tab.value : undefined);

const tabs = computed(() => {
  const {gameOptions, turmoil} = game.value;
  const all: ReadonlyArray<PanelTab> = ['now', 'cards', 'actions', 'colonies', 'politics', 'goals', 'players'];
  return all.filter((tab) => {
    switch (tab) {
    case 'cards':
    case 'actions': return ownView.value !== undefined;
    case 'colonies': return gameOptions.expansions.colonies;
    case 'politics': return turmoil !== undefined;
    default: return true;
    }
  });
});

/** True while the player may take an action. The panels and `TurnBox` then replace the original prompt. */
const isMenuOpen = computed(() => ActionMenu.from(props.playerView.waitingFor) !== undefined);

/** The prompt that `BuyCardsDialog` replaces. `undefined` when the player is asked for anything else. */
const buyPrompt = computed(() => ownView.value === undefined ? undefined : BuyPrompt.from(ownView.value));

/**
 * True when the game waits for this player to answer a prompt.
 *
 * The action menu does not count. It is there for the whole turn, and the player may look around first.
 */
const decisionNeeded = computed(() => {
  const waitingFor = props.playerView.waitingFor;
  return waitingFor !== undefined && !waitingFor.optional && !isMenuOpen.value;
});

/** True when the only thing to do is to choose a space on the map, for a prompt or for an action from the menu. */
const isPlacing = computed(() =>
  (isMenuOpen.value || props.playerView.waitingFor?.type === 'space') && mapSelection.spaces !== undefined);

/** True while the panel covers the place of the map. The map comes back for the choice of a space. */
const isExpanded = computed(() => wantsExpanded.value && panelOpen.value && !isPhone.value && !isPlacing.value);

/** True when the map of a phone has the screen for itself. It then says below the map what the space is for. */
const isPlacingOnPhone = computed(() => isPhone.value && isPlacing.value && !panelOpen.value);

/** On a phone, the hand makes room for the drawer, and for a larger map during the choice of a space. */
const handVisible = computed(() => !isPhone.value || (!panelOpen.value && !isPlacingOnPhone.value));

/** The tab where the player answers the server, and so the one that may offer spaces on the map. */
const inputTab = computed((): PanelTab => isMenuOpen.value ? 'actions' : 'now');

/** Shows a tab with its usual contents, so the details of a card close. */
function openTab(newTab: PanelTab, newStart?: PanelStart) {
  selectedName.value = undefined;
  tab.value = newTab;
  start.value = newStart;
  panelOpen.value = true;
}

function hidePanel() {
  panelOpen.value = false;
  selectedName.value = undefined;
}

/** Shows a tab from the navigation. On a phone, the button of the open tab closes the drawer. */
function selectTab(newTab: PanelTab) {
  if (isPhone.value && visibleTab.value === newTab && selectedCard.value === undefined) {
    hidePanel();
  } else {
    openTab(newTab);
  }
}

/**
 * Shows the prompt that offers spaces on the map.
 *
 * On a phone, it stays behind the map if there is nothing else to answer.
 */
function showInput() {
  // Has to be asked first. Another tab withdraws the spaces.
  const isMapEnough = isPhone.value && isPlacing.value;
  openTab(inputTab.value);
  if (isMapEnough) {
    panelOpen.value = false;
  }
}

/** Takes back the choice of an action that needs a space. Its panel offers the spaces only while it is mounted. */
function cancelPlacing() {
  openTab('now');
  hidePanel();
}

function showDecision() {
  openTab('now');
  buyCards.value?.show();
}

/**
 * Shows the prompt and answers it with a space on the map.
 *
 * `SelectSpace` asks for confirmation in a modal dialog inside the panel. If its tab were out of sight, the dialog
 * would block the page without being visible.
 */
async function selectSpace(spaceId: SpaceId) {
  showInput();
  // A dialog that is not on screen yet can't take the keyboard focus.
  await nextTick();
  mapSelection.select(spaceId);
}

/** Shows the prompt when the player chooses a space it offers on one of the old boards. See `selectSpace`. */
function maybeShowPrompt(event: Event) {
  const space = (event.target as Element).closest<HTMLElement>('.board-space-selectable');
  // `SelectSpace` sets `onclick` on the spaces it offers, and only on those.
  if (space?.onclick) {
    showInput();
  }
}

/** Answers the current prompt from outside the panel. `WaitingFor` is the only one that sends answers. */
function respond(response: InputResponse) {
  prompt.value?.onsave(response);
}

function highlightSpace(spaceId: SpaceId) {
  // The space has to be in sight.
  wantsExpanded.value = false;
  // Scrolls to the right board, and knows the spaces of the Moon.
  gameBoard.value?.highlightSpace(spaceId);
  marsMap.value?.highlightSpace(spaceId);
}

/** Shows the details of a card in the hand, or the lists of cards if the details are on screen. */
function toggleCard(name: CardName) {
  const isOpen = selectedName.value === name;
  openTab('cards');
  if (!isOpen) {
    selectedName.value = name;
  }
}

/**
 * Moves the focus to where the player goes on, if what had it is gone.
 *
 * Otherwise the next Tab could start from the top of the page.
 */
function maybeRecoverFocus() {
  const focused = document.activeElement;
  // An open window has the focus, even when what it belongs to is out of sight.
  if (focused !== null && focused !== document.body && (focused.closest('dialog[open]') !== null || !focused.matches(OUT_OF_USE))) {
    return;
  }
  if (isPlacing.value) {
    marsMap.value?.focus();
  } else if (panelOpen.value) {
    sidePanel.value?.focus();
  } else {
    navRail.value?.focus();
  }
}

/** The tab that a key opens. `undefined` for other keys, and when the game doesn't have the tab. */
function tabForKey(code: string): PanelTab | undefined {
  switch (code) {
  case KeyboardNavigation.PLAYERSOVERVIEW: return 'players';
  case KeyboardNavigation.COLONIES: return tabs.value.find((tab) => tab === 'colonies');
  default: return tabs.value[Number(/^Digit(\d)$/.exec(code)?.[1]) - 1];
  }
}

/** Handles the keys that `ShortcutsDialog` lists. Letters go by their place on the keyboard, as in the old view. */
function onKeydown(event: KeyboardEvent) {
  const isInField = event.target instanceof Element && event.target.closest(FIELDS) !== null;
  if (event.ctrlKey || event.metaKey || event.altKey || isInField || document.querySelector(OPEN_WINDOWS) !== null) {
    return;
  }
  const tabToOpen = tabForKey(event.code);
  // Comes before the check for Shift, which most keyboards need for this one. On some, it is on a digit.
  if (event.key === '?') {
    shortcuts.value?.show();
  } else if (event.shiftKey) {
    return;
  } else if (event.code === KeyboardNavigation.GAMEBOARD) {
    wantsExpanded.value = false;
    nextTick(() => marsMap.value?.focus());
  } else if (event.code === KeyboardNavigation.HAND && handBar.value !== undefined) {
    if (handVisible.value) {
      handBar.value.focus();
    } else {
      hidePanel();
      nextTick(() => handBar.value?.focus());
    }
  } else if (tabToOpen !== undefined) {
    openTab(tabToOpen);
    nextTick(() => sidePanel.value?.focus());
  } else {
    return;
  }
  event.preventDefault();
}

// The server gives every prompt its own `requestId`, so other updates leave the panel alone.
watch(() => decisionNeeded.value ? props.playerView.requestId : undefined, (requestId) => {
  if (requestId !== undefined) {
    openTab('now');
    if (isPhone.value && props.playerView.waitingFor?.type === 'space') {
      hidePanel();
    }
  }
}, {immediate: isPhone.value});

// On a phone, the drawer covers a part of the map, so it closes when an action needs a space.
watch(isPlacing, (isPlacing) => {
  if (isPlacing && isPhone.value) {
    panelOpen.value = false;
  }
});

// Turning the device, or resizing the window, starts with the usual view of the new layout.
watch(isPhone, (isPhone) => {
  panelOpen.value = !isPhone || (decisionNeeded.value && !isPlacing.value);
});

// Runs before the page changes. A control that is removed, hidden or disabled loses the focus.
watch([() => props.playerView, visibleTab, selectedName], async () => {
  const focused = document.activeElement;
  // Without a focus there is nothing to lose. The hand looks after its own, while it is in sight.
  if (focused === null || focused === document.body || (handVisible.value && handBar.value?.$el.contains(focused))) {
    return;
  }
  await nextTick();
  maybeRecoverFocus();
});

// The server sends a new view whenever the game changes.
watch(() => props.playerView, ({game}) => log.update(game.generation), {immediate: true});

/** The search for life in the window. */
const shownSearch = ref<SearchForLifeResult>();
/** The position of the last search that needs no window. */
let knownSearch: number | undefined;
/** False until the first log is here. What it has, happened before the player came. */
let hasLog = false;

watch(() => log.get(game.value.generation), (messages) => {
  const color = ownView.value?.thisPlayer.color;
  if (messages === undefined || color === undefined) {
    return;
  }
  const search = lastSearchForLife(messages, color);
  if (hasLog && search !== undefined && search.index !== knownSearch) {
    shownSearch.value = search;
  }
  knownSearch = search?.index;
  hasLog = true;
}, {immediate: true});

// Positions start anew with every generation.
watch(() => game.value.generation, () => {
  knownSearch = undefined;
});

function closeSearch() {
  shownSearch.value = undefined;
  nextTick(maybeRecoverFocus);
}

onMounted(() => {
  document.documentElement.classList.add(PAGE_CLASS);
  watch(isPhone, (isPhone) => document.documentElement.classList.toggle(PHONE_PAGE_CLASS, isPhone), {immediate: true});
  document.title = gameDocumentTitle(props.playerView.game);
  window.addEventListener('keydown', onKeydown);
});

onBeforeUnmount(() => {
  document.documentElement.classList.remove(PAGE_CLASS, PHONE_PAGE_CLASS);
  window.removeEventListener('keydown', onKeydown);
});
</script>

<style scoped>
/*
 * The existing components have fixed sizes, made for a full page. Until they are replaced, the regions scroll.
 *
 * Scrolling regions are positioned so that absolutely positioned descendants scroll along.
 */
.desktop-backdrop {
  position: absolute;
  z-index: -1;
  inset: 0;
  pointer-events: none;
}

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

.desktop-spectator {
  margin-right: 1rem;
  padding: .3rem .6rem;
  border-radius: 99px;
  box-shadow: inset 0 0 0 1px var(--line);
  color: var(--acc);
  font-size: var(--t-s);
}

.desktop-placing {
  flex: 1;
}

.desktop-decision-button,
.desktop-placing-cancel {
  min-height: var(--tap);
  padding: 0 1rem;
  border: 0;
  border-radius: 99px;
  background: var(--me);
  color: var(--on);
  font: inherit;
  cursor: pointer;
}
</style>
