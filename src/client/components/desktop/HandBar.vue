<template>
  <section class="desktop-hand" aria-labelledby="desktop-hand-title">
    <div class="desktop-hand-head">
      <h2 id="desktop-hand-title">{{ $t('Cards In Hand') }}</h2>
      <span class="desktop-hand-count" data-test="hand-count">{{ PluralText.CARDS.format(cards.length) }}</span>
      <select v-model="sortKey" class="desktop-hand-control" :aria-label="$t('Sort cards')" data-test="sort">
        <option value="">{{ $t('Sort') }}</option>
        <option v-for="option in SORT_OPTIONS"
          :key="option.key"
          :value="option.key"
          :disabled="option.key === 'playable' && playableCards === undefined">{{ $t(option.label) }}</option>
      </select>
      <button ref="toggle"
        type="button"
        class="desktop-hand-control"
        :aria-expanded="!folded"
        data-test="toggle-hand"
        @click="toggleHand">{{ $t(folded ? 'Unfold cards' : 'Fold cards') }}</button>
    </div>
    <div class="desktop-hand-body" :class="{'desktop-hand-body--folded': folded}">
      <button v-if="hiddenBefore > 0"
        ref="previous"
        type="button"
        class="desktop-hand-arrow desktop-hand-arrow--left"
        :aria-label="arrowLabel('Scroll left, out of view: ${0}', hiddenBefore)"
        data-test="scroll-left"
        @click="scrollCards(-1)">
        <svg viewBox="0 0 10 16" aria-hidden="true"><path d="M8 2L2 8l6 6" /></svg>
        <span>+{{ hiddenBefore }}</span>
      </button>
      <div ref="list"
        class="desktop-hand-cards"
        :class="{'desktop-hand-cards--more-before': hiddenBefore > 0, 'desktop-hand-cards--more-after': hiddenAfter > 0}"
        data-test="hand-cards"
        @scroll.passive="measure"
        @wheel="scrollByWheel"
        @keydown="moveFocus">
        <CompactCard v-for="card in orderedCards"
          :key="card.name"
          class="desktop-hand-card"
          :card="card"
          :playable="isPlayable(card)"
          :selected="card.name === selected"
          :folded="folded"
          @select="emit('select', card.name)" />
      </div>
      <button v-if="hiddenAfter > 0"
        ref="next"
        type="button"
        class="desktop-hand-arrow desktop-hand-arrow--right"
        :aria-label="arrowLabel('Scroll right, out of view: ${0}', hiddenAfter)"
        data-test="scroll-right"
        @click="scrollCards(1)">
        <span>+{{ hiddenAfter }}</span>
        <svg viewBox="0 0 10 16" aria-hidden="true"><path d="M2 2l6 6-6 6" /></svg>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue';
import {ActionMenu} from '@/client/components/desktop/ActionMenu';
import CompactCard from '@/client/components/desktop/CompactCard.vue';
import {PluralText} from '@/client/components/desktop/PluralText';
import {$t} from '@/client/directives/i18n';
import {CardOrderStorage} from '@/client/utils/CardOrderStorage';
import {getPreferences, PreferencesManager} from '@/client/utils/PreferencesManager';
import {sortCards, SortKey} from '@/client/utils/SortOrder';
import {CardName} from '@/common/cards/CardName';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {CardModel} from '@/common/models/CardModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';

/** Part of the visible width that one click on an arrow scrolls. */
const SCROLL_STEP = .6;
/** Height of a line in pixels, for mice that report the wheel in lines. */
const WHEEL_LINE = 30;
/** Pixels a card may stick out before it counts as out of view. Positions are often not whole numbers. */
const TOLERANCE = 2;

const SORT_OPTIONS: ReadonlyArray<{key: SortKey, label: string}> = [
  {key: 'cost', label: 'By cost'},
  {key: 'playable', label: 'Playable first'},
  {key: 'type', label: 'By type'},
  {key: 'vp', label: 'By points'},
];

const props = defineProps<{
  playerView: PlayerViewModel;
  /** Everything in the hand: preludes, CEOs and projects. */
  cards: ReadonlyArray<CardModel>;
  /** The card whose details are open. */
  selected?: CardName;
}>();

const emit = defineEmits<{
  /** The player clicked a card, which may be the selected one. */
  select: [name: CardName];
}>();

const list = ref<HTMLElement>();
const previous = ref<HTMLElement>();
const next = ref<HTMLElement>();
const toggle = ref<HTMLElement>();

/** Numbers of cards that are fully or partly out of view on each side. */
const hiddenBefore = ref(0);
const hiddenAfter = ref(0);

/** The sort the player picked last. `undefined` before that. */
const pickedSort = ref<SortKey>();
const cardOrder = ref(CardOrderStorage.getCardOrder(props.playerView.id));

/** True while the cards show only their cost and name. */
const folded = computed(() => getPreferences().hide_hand);
const orderedCards = computed(() => CardOrderStorage.getOrdered(cardOrder.value, props.cards));

/** The projects that can be played now. `undefined` when the server has not said, as on another player's turn. */
const playableCards = computed((): ReadonlySet<CardName> | undefined => {
  const menu = ActionMenu.from(props.playerView.waitingFor);
  if (menu === undefined) {
    return undefined;
  }
  // The menu offers this action only if at least one card can be played.
  const cards = menu.get('playCard')?.input.cards ?? [];
  return new Set(cards.filter((card) => !card.isDisabled).map((card) => card.name));
});

const projects = computed(() => new Set(props.playerView.cardsInHand.map((card) => card.name)));

/** Whether the card can be played now. `undefined` for preludes and CEOs, which the action menu is not about. */
function isPlayable(card: CardModel): boolean | undefined {
  return projects.value.has(card.name) ? playableCards.value?.has(card.name) : undefined;
}

function arrowLabel(message: string, hidden: number): string {
  // Markdown is the kind of data that is not translated again.
  return $t({message, data: [{type: LogMessageDataType.MARKDOWN, value: PluralText.CARDS.format(hidden)}]});
}

function sorted(key: SortKey): ReadonlyArray<CardModel> {
  return sortCards(orderedCards.value, {key, reversed: false}, isPlayable);
}

/**
 * The sort the player picked, as long as the cards are in that order. Otherwise empty.
 *
 * Cards never move by themselves. When a new card or a payment breaks the sort, the player can pick it again. Picking
 * the empty one restores the order in which the server sends the cards.
 */
const sortKey = computed({
  get(): SortKey | '' {
    const key = pickedSort.value;
    if (key === undefined) {
      return '';
    }
    return sorted(key).every((card, index) => card.name === orderedCards.value[index].name) ? key : '';
  },
  set(key: SortKey | '') {
    const cards = key === '' ? [] : sorted(key);
    pickedSort.value = key === '' ? undefined : key;
    cardOrder.value = Object.fromEntries(cards.map((card, index) => [card.name, index + 1]));
    CardOrderStorage.updateCardOrder(props.playerView.id, cardOrder.value);
    if (list.value !== undefined) {
      list.value.scrollLeft = 0;
    }
  },
});

function toggleHand() {
  PreferencesManager.INSTANCE.set('hide_hand', !folded.value);
}

/** The cards on screen, from left to right. */
function cardElements(): Array<HTMLElement> {
  return Array.from(list.value?.children ?? []) as Array<HTMLElement>;
}

/** Counts the cards out of view. An arrow that is about to disappear passes the focus to the card at that end. */
function measure() {
  if (list.value === undefined) {
    return;
  }
  const view = list.value.getBoundingClientRect();
  const elements = cardElements();
  const boxes = elements.map((element) => element.getBoundingClientRect());
  hiddenBefore.value = boxes.filter((box) => box.left < view.left - TOLERANCE).length;
  hiddenAfter.value = boxes.filter((box) => box.right > view.right + TOLERANCE).length;

  const focused = document.activeElement;
  // Vue removes the arrows later, so they still have the focus here.
  if (hiddenBefore.value === 0 && previous.value !== undefined && focused === previous.value) {
    (elements[0] ?? toggle.value)?.focus({preventScroll: true});
  }
  if (hiddenAfter.value === 0 && next.value !== undefined && focused === next.value) {
    (elements[elements.length - 1] ?? toggle.value)?.focus({preventScroll: true});
  }
}

function scrollBehavior(): 'auto' | 'smooth' {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

function scrollCards(direction: -1 | 1) {
  list.value?.scrollBy({left: direction * list.value.clientWidth * SCROLL_STEP, behavior: scrollBehavior()});
}

/** Scrolls sideways when the wheel turns. Zooming and sideways wheels keep working as usual. */
function scrollByWheel(event: WheelEvent) {
  const element = list.value;
  if (element === undefined ||
    event.ctrlKey ||
    Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
    element.scrollWidth <= element.clientWidth) {
    return;
  }
  event.preventDefault();
  const unit = {
    [WheelEvent.DOM_DELTA_PIXEL]: 1,
    [WheelEvent.DOM_DELTA_LINE]: WHEEL_LINE,
    [WheelEvent.DOM_DELTA_PAGE]: element.clientWidth,
  }[event.deltaMode] ?? 1;
  element.scrollLeft += event.deltaY * unit;
}

/** Moves the focus between the cards with the arrow keys, Home and End. The browser scrolls the card into view. */
function moveFocus(event: KeyboardEvent) {
  // With these, the keys belong to the browser. Alt and an arrow go back a page, for example.
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
    return;
  }
  const elements = cardElements();
  const index = elements.indexOf(event.target as HTMLElement);
  const targets: Partial<Record<string, HTMLElement>> = {
    ArrowLeft: elements[index - 1],
    ArrowRight: elements[index + 1],
    Home: elements[0],
    End: elements[elements.length - 1],
  };
  const target = targets[event.key];
  if (target !== undefined) {
    event.preventDefault();
    target.focus();
  }
}

// Runs before the page changes. A focused card that is moved or removed loses the focus.
watch(orderedCards, async (cards, oldCards) => {
  const oldIndex = cardElements().findIndex((element) => element === document.activeElement);
  await nextTick();
  measure();
  if (oldIndex !== -1 && document.activeElement === document.body) {
    const newIndex = cards.findIndex((card) => card.name === oldCards[oldIndex].name);
    const index = newIndex === -1 ? Math.min(oldIndex, cards.length - 1) : newIndex;
    (cardElements()[index] ?? toggle.value)?.focus();
  }
});

watch(() => props.selected, (selected) => {
  const index = orderedCards.value.findIndex((card) => card.name === selected);
  cardElements()[index]?.scrollIntoView({block: 'nearest', inline: 'nearest', behavior: scrollBehavior()});
}, {flush: 'post'});

// The width of the cards depends only on that of the list.
let observer: ResizeObserver | undefined;

onMounted(() => {
  observer = new ResizeObserver(measure);
  if (list.value !== undefined) {
    observer.observe(list.value);
  }
});

onBeforeUnmount(() => {
  observer?.disconnect();
});
</script>

<style scoped>
.desktop-hand {
  container: hand / inline-size;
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
  white-space: nowrap;
}

.desktop-hand-control {
  min-height: 1.9rem;
  padding: 0 .8rem;
  border: 0;
  border-radius: var(--r-s);
  background: var(--panel);
  box-shadow: inset 0 0 0 1px var(--line);
  color: inherit;
  font: inherit;
  font-size: var(--t-s);
  white-space: nowrap;
  cursor: pointer;
}

.desktop-hand-control:hover {
  background: var(--cell);
}

.desktop-hand-body {
  position: relative;
  isolation: isolate;
}

/*
 * `--visible` always ends with a half, so at the start the last visible card is cut in half, which shows that there are
 * more. The scroll padding shows half of the next card beside one that is scrolled into view.
 */
.desktop-hand-cards {
  --visible: 4.5;
  --space: .6rem;
  --card-width: calc((100cqw - (var(--visible) - .5) * var(--space)) / var(--visible));
  display: flex;
  gap: var(--space);
  padding: .55rem 0 .3rem;
  overflow: auto hidden;
  scroll-padding-inline: calc(var(--card-width) / 2 + var(--space));
  scrollbar-width: none;
}

.desktop-hand-cards::-webkit-scrollbar {
  display: none;
}

@container hand (min-width: 62rem) {
  .desktop-hand-cards {
    --visible: 5.5;
  }
}

@container hand (min-width: 84rem) {
  .desktop-hand-cards {
    --visible: 6.5;
  }
}

.desktop-hand-cards--more-before {
  mask-image: linear-gradient(90deg, #0002, #000 9rem);
}

.desktop-hand-cards--more-after {
  mask-image: linear-gradient(90deg, #000 calc(100% - 9rem), #0002);
}

.desktop-hand-cards--more-before.desktop-hand-cards--more-after {
  mask-image: linear-gradient(90deg, #0002, #000 9rem calc(100% - 9rem), #0002);
}

.desktop-hand-card {
  flex: 0 0 var(--card-width);
}

.desktop-hand-arrow {
  position: absolute;
  z-index: 1;
  top: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: .25rem;
  min-width: 3.2rem;
  height: 3.6rem;
  padding: 0 .5rem;
  transform: translateY(-50%);
  border: 0;
  border-radius: var(--r);
  background: var(--acc);
  box-shadow: 0 0 1rem .3rem var(--panel);
  color: var(--on);
  font: inherit;
  font-size: 1.15rem;
  cursor: pointer;
}

.desktop-hand-body--folded .desktop-hand-arrow {
  height: 2.6rem;
}

.desktop-hand-arrow--left {
  left: 0;
}

.desktop-hand-arrow--right {
  right: 0;
}

.desktop-hand-arrow:hover {
  filter: brightness(1.1);
}

.desktop-hand-arrow svg {
  width: .8rem;
  height: 1.2rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 3;
}
</style>
