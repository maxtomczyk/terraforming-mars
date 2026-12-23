<template>
  <section ref="map" class="mars-map" :aria-label="$t('Board')">
    <div class="mars-map-layer" :style="layerStyle" data-test="layer">
      <MapSpace v-for="{space, x, y} in layout.fields"
        :key="space.id"
        class="mars-map-space"
        :style="{left: `${x - left}px`, top: `${y - top}px`}"
        :space="space"
        :aresExtension="game.gameOptions.expansions.ares" />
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
        :selectableSpaces="selectableSpaces"
        :selectedSpace="selectedSpace"
        @select="emit('select', $event)" />
    </div>
  </section>
</template>

<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue';
import {BoardLayout} from '@/client/components/desktop/BoardLayout';
import MapSpace from '@/client/components/desktop/MapSpace.vue';
import OffBoardStrip from '@/client/components/desktop/OffBoardStrip.vue';
import SpaceTarget from '@/client/components/desktop/SpaceTarget.vue';
import {translateMessage} from '@/client/directives/i18n';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {GameModel} from '@/common/models/GameModel';
import {SpaceModel} from '@/common/models/SpaceModel';
import {SpaceId} from '@/common/Types';

/** As long as on the old board, in ms. */
const HIGHLIGHT_DURATION = 3000;

const props = defineProps<{
  game: GameModel;
  /** Spaces the player may choose now. May include spaces that are not on Mars. */
  selectableSpaces?: ReadonlySet<SpaceId>;
  /** The space marked as chosen. */
  selectedSpace?: SpaceId;
}>();

const emit = defineEmits<{
  select: [spaceId: SpaceId];
}>();

const highlightedSpace = ref<SpaceId>();
let highlightTimer: number | undefined;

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

function targetLabel(space: SpaceModel): string {
  // A coordinate has letters, but `MARKDOWN` data is not looked up in the translations.
  return translateMessage({
    message: 'Select space ${0}',
    data: [{type: LogMessageDataType.MARKDOWN, value: space.a9 ?? space.id}],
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

defineExpose({highlightSpace});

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
</style>
