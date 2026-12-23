<template>
  <section ref="map" class="mars-map" :aria-label="$t('Board')">
    <div class="mars-map-layer" :style="layerStyle" data-test="layer">
      <MapSpace v-for="{space, x, y} in layout.fields"
        :key="space.id"
        class="mars-map-space"
        :style="{left: `${x - left}px`, top: `${y - top}px`}"
        :space="space"
        :aresExtension="game.gameOptions.expansions.ares" />
      <OffBoardStrip class="mars-map-off-board" :spaces="layout.offBoard" :aresExtension="game.gameOptions.expansions.ares" />
    </div>
  </section>
</template>

<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue';
import {BoardLayout} from '@/client/components/desktop/BoardLayout';
import MapSpace from '@/client/components/desktop/MapSpace.vue';
import OffBoardStrip from '@/client/components/desktop/OffBoardStrip.vue';
import {GameModel} from '@/common/models/GameModel';

const props = defineProps<{
  game: GameModel;
}>();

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

.mars-map-off-board {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
}
</style>
