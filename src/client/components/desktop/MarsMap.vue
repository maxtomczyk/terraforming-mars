<template>
  <section ref="map" class="mars-map" tabindex="-1" :aria-label="$t('Board')">
    <div class="mars-map-layer" :style="layerStyle" data-test="layer">
      <MarsGlobe class="mars-map-globe" :greening="Greening.forGame(game)" />
      <MapSpace v-for="{space, x, y} in layout.fields"
        :key="space.id"
        class="mars-map-space"
        :style="{left: `${x - left}px`, top: `${y - top}px`}"
        :title="tilesHidden ? locationOf(space) : PlaceNames.of(game.gameOptions.boardName, space)"
        :space="space"
        :aresExtension="game.gameOptions.expansions.ares"
        :tilesHidden="tilesHidden" />
      <template v-for="{space, x, y} in layout.fields" :key="space.id">
        <SpaceTarget v-if="selectableSpaces?.has(space.id)"
          class="mars-map-space mars-map-target"
          :style="{left: `${x - left}px`, top: `${y - top}px`}"
          :label="targetLabel(space)"
          :selected="space.id === selectedSpace"
          @click="emit('select', space.id)" />
        <div v-if="space.id === highlightedSpace"
          class="mars-map-space mars-map-highlight"
          :style="{left: `${x - left}px`, top: `${y - top}px`}"
          data-test="highlight"></div>
      </template>
      <OffBoardStrip class="mars-map-off-board"
        :spaces="layout.offBoard"
        :aresExtension="game.gameOptions.expansions.ares"
        :tilesHidden="tilesHidden"
        :selectableSpaces="selectableSpaces"
        :selectedSpace="selectedSpace"
        @select="emit('select', $event)" />
    </div>
    <!-- The label says what the button does next, so it needs no `aria-pressed`. -->
    <button type="button"
      class="mars-map-toggle"
      :class="{'mars-map-toggle--on': tilesHidden}"
      data-test="toggle-tiles"
      @click="tilesHidden = !tilesHidden">{{ $t(tilesHidden ? 'Show tiles' : 'Show bonuses') }}</button>
    <div class="mars-map-messages">
      <div v-if="game.isTerraformed" class="mars-map-notice" data-test="terraformed">{{ $t('Mars is Terraformed!') }}</div>
      <PurgeWarning v-if="isPurgeNear" class="mars-map-notice" :expectedPurgeTimeMs="game.expectedPurgeTimeMs" />
      <StatusMessage :prompt="prompt" :event="lastEvent" />
    </div>
  </section>
</template>

<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, shallowRef, watch} from 'vue';
import PurgeWarning from '@/client/components/common/PurgeWarning.vue';
import {BoardLayout} from '@/client/components/desktop/BoardLayout';
import {Greening} from '@/client/components/desktop/Greening';
import MapSpace from '@/client/components/desktop/MapSpace.vue';
import MarsGlobe from '@/client/components/desktop/MarsGlobe.vue';
import OffBoardStrip from '@/client/components/desktop/OffBoardStrip.vue';
import {PlaceNames} from '@/client/components/desktop/PlaceNames';
import SpaceTarget from '@/client/components/desktop/SpaceTarget.vue';
import StatusMessage from '@/client/components/desktop/StatusMessage.vue';
import {translateMessage, translateText} from '@/client/directives/i18n';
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

const layout = computed(() => new BoardLayout(props.game.spaces));
const viewBox = computed(() => layout.value.viewBox.split(' ').map(Number));
const left = computed(() => viewBox.value[0]);
const top = computed(() => viewBox.value[1]);

/** Fits the whole planet in the region, as an SVG with this `viewBox` would. */
const layerStyle = computed(() => {
  const [, , width, height] = viewBox.value;
  const scale = Math.min(region.value.width / width, region.value.height / height);
  return {
    width: `${width}px`,
    height: `${height}px`,
    transform: `translate(-50%, -50%) scale(${scale})`,
  };
});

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

/** Draws attention to a space for a few seconds. */
function highlightSpace(spaceId: SpaceId) {
  window.clearTimeout(highlightTimer);
  highlightedSpace.value = spaceId;
  highlightTimer = window.setTimeout(() => {
    highlightedSpace.value = undefined;
  }, HIGHLIGHT_DURATION);
}

/** Moves the focus to the map as a whole. From there, Tab leads to the first space the player may choose. */
function focus() {
  map.value?.focus();
}

defineExpose({focus, highlightSpace});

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
