<template>
  <section ref="map" class="mars-map" tabindex="-1" :aria-label="$t('Board')" @click.capture="pickSpace" @scroll.capture="keepInPlace">
    <component v-if="is3dOn && mars3d !== undefined"
      :is="mars3d"
      ref="planet"
      :fields="layout.fields"
      :greening="Greening.forGame(game)"
      :tilesHidden="tilesHidden"
      :region="region"
      :mapSize="mapSize"
      :selectableSpaces="selectableSpaces"
      :backdrop="backdrop"
      :surface="shows3d ? map : undefined"
      @placed="places = $event"
      @ready="is3dReady = true"
      @failed="giveUp3d" />
    <div ref="scroller"
      class="mars-map-scroller"
      :class="{'mars-map-scroller--zoomable': zoomable}"
      data-test="scroller"
      @touchstart="startPinch"
      @touchmove="pinch"
      @touchend="endPinch"
      @touchcancel="endPinch">
      <div class="mars-map-stage" :style="stageStyle">
        <div class="mars-map-layer" :style="layerStyle" data-test="layer">
          <!-- Stays until the 3D map is ready, and then fades out above it. -->
          <Transition name="mars-map-fade">
            <MarsGlobe v-if="!shows3d" class="mars-map-globe" :greening="Greening.forGame(game)" />
          </Transition>
          <MapSpace v-for="{space, style, relief} in spots"
            :key="space.id"
            class="mars-map-space"
            :style="style"
            :title="tilesHidden ? locationOf(space) : PlaceNames.of(game.gameOptions.boardName, space)"
            :space="space"
            :aresExtension="game.gameOptions.expansions.ares"
            :tilesHidden="tilesHidden"
            :relief="relief" />
          <template v-for="{space, hexStyle} in spots" :key="space.id">
            <SpaceTarget v-if="selectableSpaces?.has(space.id)"
              class="mars-map-space mars-map-target"
              :class="{'mars-map-target--drawn': shows3d}"
              :style="hexStyle"
              :label="targetLabel(space)"
              :selected="space.id === selectedSpace"
              @focus="showFocused($event, space.id)"
              @click="emit('select', space.id)" />
            <div v-if="space.id === highlightedSpace"
              class="mars-map-space mars-map-highlight"
              :style="hexStyle"
              data-test="highlight"></div>
          </template>
          <OffBoardStrip class="mars-map-off-board"
            :class="{'mars-map-off-board--above': shows3d}"
            :spaces="layout.offBoard"
            :aresExtension="game.gameOptions.expansions.ares"
            :tilesHidden="tilesHidden"
            :selectableSpaces="selectableSpaces"
            :selectedSpace="selectedSpace"
            @select="emit('select', $event)" />
        </div>
      </div>
    </div>
    <div v-if="zoomable" class="mars-map-zoom">
      <button type="button"
        class="mars-map-zoom-button"
        :disabled="zoom >= MapZoom.MAX"
        :aria-label="$t('Zoom in')"
        :title="$t('Zoom in')"
        data-test="zoom-in"
        @click="setZoom(zoom * MapZoom.STEP)">+</button>
      <button type="button"
        class="mars-map-zoom-button"
        :disabled="zoom <= MapZoom.MIN"
        :aria-label="$t('Zoom out')"
        :title="$t('Zoom out')"
        data-test="zoom-out"
        @click="setZoom(zoom / MapZoom.STEP)">−</button>
    </div>
    <!-- The label says what the button does next, so it needs no `aria-pressed`. -->
    <button type="button"
      class="mars-map-toggle"
      :class="{'mars-map-toggle--on': tilesHidden}"
      data-test="toggle-tiles"
      :aria-label="zoomable ? toggleLabel : undefined"
      :title="zoomable ? toggleLabel : undefined"
      @click="tilesHidden = !tilesHidden">
      <svg v-if="zoomable" class="mars-map-toggle-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M1 12c5-9 17-9 22 0-5 9-17 9-22 0z" fill="none" stroke="currentColor" stroke-width="2.2" />
        <circle cx="12" cy="12" r="3.5" fill="currentColor" />
      </svg>
      <template v-else>{{ toggleLabel }}</template>
    </button>
    <button v-if="!zoomable"
      type="button"
      role="switch"
      class="mars-map-toggle mars-map-switch"
      :class="{'mars-map-toggle--on': is3dOn}"
      data-test="toggle-3d"
      :aria-checked="is3dOn"
      :aria-label="$t('3D map')"
      :title="$t('3D map')"
      @click="toggle3d">3D</button>
    <div class="mars-map-messages">
      <div v-if="game.isTerraformed" class="mars-map-notice" data-test="terraformed">{{ $t('Mars is Terraformed!') }}</div>
      <PurgeWarning v-if="isPurgeNear" class="mars-map-notice" :expectedPurgeTimeMs="game.expectedPurgeTimeMs" />
      <StatusMessage :prompt="prompt" :event="lastEvent" />
    </div>
  </section>
</template>

<script setup lang="ts">
// Without `type`, Vue would take `Component` for the tag `<component>` in the template, and keep the import.
import {type Component, computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, type StyleValue, watch} from 'vue';
import PurgeWarning from '@/client/components/common/PurgeWarning.vue';
import {BoardLayout} from '@/client/components/desktop/BoardLayout';
import {Greening} from '@/client/components/desktop/Greening';
import MapSpace from '@/client/components/desktop/MapSpace.vue';
import {MapZoom} from '@/client/components/desktop/MapZoom';
import MarsGlobe from '@/client/components/desktop/MarsGlobe.vue';
import OffBoardStrip from '@/client/components/desktop/OffBoardStrip.vue';
import {PlaceNames} from '@/client/components/desktop/PlaceNames';
import SpaceTarget from '@/client/components/desktop/SpaceTarget.vue';
import StatusMessage from '@/client/components/desktop/StatusMessage.vue';
import {Place} from '@/client/components/desktop/map3d/BoardAdapter';
import {$t, translateMessage, translateText} from '@/client/directives/i18n';
import {getPreferences, PreferencesManager} from '@/client/utils/PreferencesManager';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {Message} from '@/common/logs/Message';
import {GameModel} from '@/common/models/GameModel';
import {SpaceModel} from '@/common/models/SpaceModel';
import {tileTypeToString} from '@/common/TileType';
import {SpaceId} from '@/common/Types';

/** As long as on the old board, in ms. */
const HIGHLIGHT_DURATION = 3000;
/** The time before the purge when `PurgeWarning` turns red, in ms. Until then, it would only cover the map. */
const PURGE_WARNING_PERIOD = 48 * 3_600_000;

const props = defineProps<{
  game: GameModel;
  /** Spaces the player may choose now. May include spaces that are not on Mars. */
  selectableSpaces?: ReadonlySet<SpaceId>;
  /** The space marked as chosen. */
  selectedSpace?: SpaceId;
  /** What the player has to choose a space for. */
  prompt?: string | Message;
  /** True to let the player zoom in, with buttons or two fingers, and scroll. For screens too small for the whole map. */
  zoomable?: boolean;
  /** An element behind the map where the 3D map draws its planet. Without it, the planet stays inside the map. */
  backdrop?: HTMLElement;
}>();

/** True while the map shows the bonuses under the tiles. */
const tilesHidden = defineModel<boolean>('tilesHidden', {default: false});

const emit = defineEmits<{
  select: [spaceId: SpaceId];
}>();

const highlightedSpace = ref<SpaceId>();
let highlightTimer: number | undefined;

/** Names the tiles of the latest update that brought any. */
const lastEvent = shallowRef<Message>();

const map = ref<HTMLElement>();
/** Size of the map region on screen, in px. */
const region = ref({width: 0, height: 0});

const scroller = ref<HTMLElement>();
/** 1 when the whole map is in sight. */
const zoom = ref(MapZoom.MIN);

const layout = computed(() => new BoardLayout(props.game.spaces));
const viewBox = computed(() => layout.value.viewBox.split(' ').map(Number));
const left = computed(() => viewBox.value[0]);
const top = computed(() => viewBox.value[1]);

const mapSize = computed(() => ({width: viewBox.value[2], height: viewBox.value[3]}));
/** The scale that fits the whole planet in the region, as an SVG with this `viewBox` would. */
const fit = computed(() => MapZoom.fit(region.value, mapSize.value));
const scale = computed(() => fit.value * zoom.value);

const layerStyle = computed(() => ({
  width: `${mapSize.value.width}px`,
  height: `${mapSize.value.height}px`,
  transform: `translate(-50%, -50%) scale(${scale.value})`,
}));

/** `undefined` while the map can't be larger than the region. */
const stageStyle = computed(() => {
  if (!props.zoomable) {
    return undefined;
  }
  const {width, height} = MapZoom.stage(region.value, mapSize.value, scale.value);
  return {width: `${width}px`, height: `${height}px`};
});

/** Draws the planet in 3D. `undefined` until a player asks for it, because it is a large download. */
const mars3d = shallowRef<Component>();
/** True once `mars3d` has drawn the map. */
const is3dReady = ref(false);
/** True when the last try to show the map in 3D didn't work. */
const has3dFailed = ref(false);
/** True when the player wants the 3D map, and has a screen for it. A phone has too little room for the tilted spaces. */
const is3dOn = computed(() => getPreferences().map_3d && !props.zoomable && !has3dFailed.value);
/** True while the 3D map is on screen. Until it is ready, the flat map stays. */
const shows3d = computed(() => is3dOn.value && is3dReady.value);

/** The 3D map, while it is there. */
const planet = ref<{
  pick: (clientX: number, clientY: number) => SpaceId | undefined,
  /** Moves the board if a space is out of sight. */
  reveal: (spaceId: SpaceId) => void,
}>();
/** Where the 3D map shows the spaces, in px from the corner of the region. */
const places = shallowRef<ReadonlyMap<SpaceId, Place>>(new Map());

type Spot = {
  space: SpaceModel;
  style: StyleValue;
  /** For what covers the whole hex. */
  hexStyle: StyleValue;
  /** See `MapSpace`. */
  relief?: 'ground' | 'modelled';
};

/** The spaces in their places, on the flat map or on the 3D map. */
const spots = computed((): ReadonlyArray<Spot> => layout.value.fields.map(({space, x, y}) => {
  const place = shows3d.value ? places.value.get(space.id) : undefined;
  if (place === undefined || scale.value === 0) {
    const style = {left: `${x - left.value}px`, top: `${y - top.value}px`};
    return {space, style, hexStyle: style};
  }
  // From px in the region to units of the map, which is in the middle of the region.
  const position = {
    left: `${(place.x - region.value.width / 2) / scale.value + mapSize.value.width / 2}px`,
    top: `${(place.y - region.value.height / 2) / scale.value + mapSize.value.height / 2}px`,
  };
  const matrix = place.matrix.map((value) => value / scale.value);
  const [a, b, c, d] = matrix;
  const flat = `matrix(${matrix.map((value) => value.toFixed(4)).join(', ')}, 0, 0)`;
  return {
    space,
    style: {...position, '--map-flat': flat, '--map-upright': Math.sqrt(a * d - b * c)},
    hexStyle: {...position, transform: flat},
    relief: space.tileType === undefined || tilesHidden.value ? 'ground' : 'modelled',
  };
}));

const toggleLabel = computed(() => $t(tilesHidden.value ? 'Show tiles' : 'Show bonuses'));

const isPurgeNear = computed(() => {
  const {expectedPurgeTimeMs} = props.game;
  return expectedPurgeTimeMs !== 0 && expectedPurgeTimeMs - Date.now() < PURGE_WARNING_PERIOD;
});

/** The coordinate label of `space`, with the name of the place if it has one. */
function locationOf(space: SpaceModel): string {
  return [space.a9 ?? space.id, PlaceNames.of(props.game.gameOptions.boardName, space)].filter(Boolean).join(', ');
}

function targetLabel(space: SpaceModel): string {
  // A location has letters, but `MARKDOWN` data is not looked up in the translations.
  return translateMessage({
    message: 'Select space ${0}',
    data: [{type: LogMessageDataType.MARKDOWN, value: locationOf(space)}],
  });
}

/** Selects the space that the 3D map shows under the mouse. A click with the keyboard has no `detail`, and no place. */
function pickSpace(event: MouseEvent) {
  if (!shows3d.value || event.detail === 0) {
    return;
  }
  // The board can be behind the spaces beside the map, and those don't choose what is below them.
  if ((event.target as Element).closest('.off-board-space') !== null) {
    return;
  }
  const button = (event.target as Element).closest('button');
  if (button !== null && !button.classList.contains('mars-map-target')) {
    return;
  }
  const spaceId = planet.value?.pick(event.clientX, event.clientY);
  if (spaceId !== undefined && props.selectableSpaces?.has(spaceId)) {
    // The target of the space would select it again.
    event.stopPropagation();
    emit('select', spaceId);
  }
}

/** Moves the board, not the map, to a space that the keyboard reached. */
function showFocused(event: FocusEvent, spaceId: SpaceId) {
  if (shows3d.value && (event.target as Element).matches(':focus-visible')) {
    planet.value?.reveal(spaceId);
  }
}

/** Takes back what the browser scrolls to show a focused space, which would move the map away from the planet. */
function keepInPlace(event: Event) {
  if (shows3d.value && event.target instanceof Element && event.target.closest('.mars-map-stage, .mars-map-scroller, .mars-map') === event.target) {
    event.target.scrollTo?.(0, 0);
  }
}

/** Turns the 3D map on or off, for all games in this browser. Tries again if it didn't work before. */
function toggle3d() {
  const isOn = is3dOn.value;
  has3dFailed.value = false;
  PreferencesManager.INSTANCE.set('map_3d', !isOn);
}

/** Goes back to the flat map. The preference stays, so the next visit tries again. */
function giveUp3d() {
  has3dFailed.value = true;
  lastEvent.value = {message: 'The 3D map is not available. This is the flat map.', data: []};
}

watch(is3dOn, async (isOn) => {
  is3dReady.value = false;
  if (!isOn || mars3d.value !== undefined) {
    return;
  }
  try {
    const module = await import('@/client/components/desktop/map3d/MarsMap3d.vue');
    // `main.ts` hides the error of a missing file. The module is `undefined` then, which throws here.
    mars3d.value = module.default;
  } catch (err) {
    console.warn('Cannot load the 3D map.', err);
    giveUp3d();
  }
}, {immediate: true});

/** Draws attention to a space for a few seconds. */
function highlightSpace(spaceId: SpaceId) {
  window.clearTimeout(highlightTimer);
  highlightedSpace.value = spaceId;
  planet.value?.reveal(spaceId);
  highlightTimer = window.setTimeout(() => {
    highlightedSpace.value = undefined;
  }, HIGHLIGHT_DURATION);
}

type Point = {x: number, y: number};

/** Moves `point`, in units of the map, to `target` in the region, or as close as the map can scroll. */
function scrollTo(point: Point, target: Point) {
  if (scroller.value !== undefined) {
    const {x, y} = MapZoom.scrollTo(point, target, region.value, mapSize.value, scale.value);
    scroller.value.scrollLeft = x;
    scroller.value.scrollTop = y;
  }
}

/** Zooms, and keeps what is at `target` in the region in its place. */
async function setZoom(newZoom: number, target: Point = {x: region.value.width / 2, y: region.value.height / 2}) {
  if (scroller.value === undefined || region.value.width === 0) {
    return;
  }
  const {scrollLeft, scrollTop} = scroller.value;
  const point = MapZoom.pointAt(target, {x: scrollLeft, y: scrollTop}, region.value, mapSize.value, scale.value);
  zoom.value = MapZoom.clamp(newZoom);
  await nextTick();
  scrollTo(point, target);
}

/** What the current gesture with two fingers started from. */
let pinchStart: {distance: number, zoom: number} | undefined;

function distanceBetween([first, second]: TouchList): number {
  return Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY);
}

function startPinch(event: TouchEvent) {
  pinchStart = props.zoomable && event.touches.length === 2 ?
    {distance: distanceBetween(event.touches), zoom: zoom.value} :
    undefined;
}

function pinch(event: TouchEvent) {
  if (pinchStart === undefined || event.touches.length !== 2 || scroller.value === undefined) {
    return;
  }
  // Otherwise the browser would zoom the page.
  event.preventDefault();
  const {left, top} = scroller.value.getBoundingClientRect();
  const [first, second] = event.touches;
  setZoom(pinchStart.zoom * distanceBetween(event.touches) / pinchStart.distance, {
    x: (first.clientX + second.clientX) / 2 - left,
    y: (first.clientY + second.clientY) / 2 - top,
  });
}

function endPinch() {
  pinchStart = undefined;
}

/** The middle of the spaces on Mars that the player may choose. `undefined` when there are none. */
function middleOfChoice(): Point | undefined {
  const fields = layout.value.fields.filter(({space}) => props.selectableSpaces?.has(space.id));
  if (fields.length === 0) {
    return undefined;
  }
  const xs = fields.map(({x}) => x - left.value);
  const ys = fields.map(({y}) => y - top.value);
  return {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
  };
}

/** Moves the focus to the map as a whole. From there, Tab leads to the first space the player may choose. */
function focus() {
  map.value?.focus();
}

defineExpose({focus, highlightSpace});

/** The zoom before the choice of a space, and the one that the choice needs. `undefined` when there is no choice. */
let choiceZoom: {before: number, needed: number} | undefined;

// While the player chooses a space, a finger must be able to hit every one. The region often changes with the choice.
watch([() => props.zoomable && props.selectableSpaces !== undefined, fit], async ([isChoosing]) => {
  if (!isChoosing) {
    const before = choiceZoom?.before;
    choiceZoom = undefined;
    if (before !== undefined) {
      await setZoom(before);
    }
    return;
  }
  // Leaves a zoom that the player set since then alone.
  if (fit.value === 0 || (choiceZoom !== undefined && zoom.value !== choiceZoom.needed)) {
    return;
  }
  const before = choiceZoom?.before ?? zoom.value;
  choiceZoom = {before, needed: Math.max(before, MapZoom.forTapping(fit.value))};
  zoom.value = choiceZoom.needed;
  await nextTick();
  const middle = middleOfChoice();
  if (middle !== undefined) {
    scrollTo(middle, {x: region.value.width / 2, y: region.value.height / 2});
  }
}, {immediate: true});

watch(() => props.zoomable, (zoomable) => {
  if (!zoomable) {
    zoom.value = MapZoom.MIN;
  }
});

watch(() => props.game.spaces, (spaces, oldSpaces) => {
  const oldTiles = new Map(oldSpaces.map((space) => [space.id, space.tileType]));
  const placed: Array<string> = [];
  for (const {id, a9, tileType} of spaces) {
    if (tileType !== undefined && tileType !== oldTiles.get(id)) {
      const name = translateText(tileTypeToString[tileType]);
      placed.push(a9 === undefined ? name : `${name} ${a9}`);
    }
  }
  if (placed.length > 0) {
    lastEvent.value = {
      message: 'New on the map: ${0}',
      // The names are translated already, and `MARKDOWN` data is not looked up again.
      data: [{type: LogMessageDataType.MARKDOWN, value: placed.join(', ')}],
    };
  }
});

// The tiles are made of fixed-size pictures, so they need a scale factor, which CSS can't derive from a size.
let observer: ResizeObserver | undefined;

onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    const {width, height} = entry.contentRect;
    region.value = {width, height};
  });
  if (map.value !== undefined) {
    observer.observe(map.value);
  }
});

onBeforeUnmount(() => {
  observer?.disconnect();
  window.clearTimeout(highlightTimer);
});
</script>

<style scoped>
.mars-map {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.mars-map-scroller {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

/* One finger scrolls the map, and `pinch` handles two. */
.mars-map-scroller--zoomable {
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
  touch-action: pan-x pan-y;
}

.mars-map-stage {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.mars-map-layer {
  position: absolute;
  top: 50%;
  left: 50%;
  isolation: isolate;
}

/* `BoardLayout` leaves a margin of 8 around the planet, and all extra width on its right. */
.mars-map-globe {
  position: absolute;
  top: 8px;
  left: 8px;
  height: calc(100% - 16px);
  aspect-ratio: 1 / 1;
}

.mars-map-globe.mars-map-fade-leave-active {
  transition: opacity .4s ease-out;
}

.mars-map-globe.mars-map-fade-leave-to {
  opacity: 0;
}

/* The position is that of the centre of the hex. */
.mars-map-layer > .mars-map-space {
  position: absolute;
  margin: -37px 0 0 -32px;
}

/* Above the tiles, which are at 1. */
.mars-map-target,
.mars-map-highlight {
  z-index: 2;
}

/* The 3D map can move the targets there. */
.mars-map-off-board--above {
  z-index: 3;
}

/* The 3D map marks the space itself. The target only shows what the player points at, or chose. */
.mars-map-target--drawn:not(:hover, :focus-visible, [aria-pressed=true]) {
  opacity: 0;
  animation: none;
}

.mars-map-highlight {
  width: 64px;
  height: 74px;
  clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%);
  background: #fff;
  opacity: .6;
  pointer-events: none;
  animation: mars-map-highlight .5s ease-in-out infinite alternate;
}

@keyframes mars-map-highlight {
  to {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .mars-map-highlight {
    animation: none;
  }
}

.mars-map-off-board {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
}

.mars-map-toggle {
  position: absolute;
  top: 0;
  left: 0;
  min-height: var(--tap);
  padding: 0 .8rem;
  border: 0;
  border-radius: var(--r-s);
  background: var(--panel);
  color: inherit;
  font: inherit;
  cursor: pointer;
}

/* Below the button for the tiles. */
.mars-map-switch {
  top: calc(var(--tap) + .3rem);
}

.mars-map-zoom {
  display: flex;
  flex-direction: column;
  gap: .3rem;
  position: absolute;
  top: 0;
  left: 0;
}

.mars-map-zoom-button {
  width: var(--tap);
  height: var(--tap);
  padding: 0;
  border: 0;
  border-radius: var(--r-s);
  background: var(--panel);
  color: inherit;
  font: inherit;
  font-size: 1.5rem;
  line-height: 1;
  cursor: pointer;
}

.mars-map-zoom-button:disabled {
  color: var(--line);
  cursor: default;
}

.mars-map-toggle-icon {
  display: block;
  width: 24px;
  height: 24px;
}

.mars-map-toggle:hover {
  background: var(--cell);
}

.mars-map-toggle--on,
.mars-map-toggle--on:hover {
  background: var(--acc);
  color: var(--on);
}

/* The map and the region around it cut off what is outside. */
.mars-map:focus-visible,
.mars-map-toggle:focus-visible {
  outline-offset: -3px;
}

/* Lets clicks through to the spaces. */
.mars-map-messages {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: .3rem;
  position: absolute;
  bottom: 0;
  left: 0;
  max-width: 100%;
  pointer-events: none;
}

.mars-map-notice {
  padding: .5rem 1rem;
  border-radius: 1.2rem;
  background: var(--ink);
  color: var(--panel);
}

.mars-map-notice :deep(a) {
  pointer-events: auto;
}
</style>
