<template>
  <!-- Only a picture. What the player reads and clicks is in `MarsMap`, above it. -->
  <canvas ref="canvas" class="mars-map-3d" :style="style" aria-hidden="true" data-test="canvas"></canvas>
</template>

<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue';
import {Map3dScene, SceneField} from '@/client/components/desktop/map3d/Map3dScene';
import {MapProjection} from '@/client/components/desktop/map3d/MapProjection';
import {getPreferences} from '@/client/utils/PreferencesManager';

/** The planet of the 3D map, with everything that stands on it. */
const props = defineProps<{
  /** Must stay the same. A map of another size needs a new component. */
  projection: MapProjection;
  /** The spaces on Mars. */
  fields: ReadonlyArray<SceneField>;
  /** From 0, red and dusty, to 1, fully green. */
  greening: number;
  /** CSS pixels on screen for a unit of `BoardLayout`. */
  scale: number;
  /** True to leave out the tiles. */
  tilesHidden: boolean;
}>();

const emit = defineEmits<{
  /** The first picture is on screen. */
  ready: [];
  /** This browser can't show the map in 3D, or can't any more. */
  failed: [];
}>();

const canvas = ref<HTMLCanvasElement>();
// Not reactive. Vue would wrap every object of the scene, which is slow, and breaks some of them.
let scene: Map3dScene | undefined;
let observer: IntersectionObserver | undefined;

const style = computed(() => {
  const {left, top, size} = props.projection.canvas;
  return {left: `${left}px`, top: `${top}px`, width: `${size}px`, height: `${size}px`};
});

onMounted(() => {
  if (canvas.value === undefined) {
    return;
  }
  try {
    scene = new Map3dScene(canvas.value, props.projection, {
      onReady: () => emit('ready'),
      onLost: () => emit('failed'),
    }, getPreferences().desktop_animations);
  } catch (err) {
    console.warn('Cannot show the map in 3D.', err);
    emit('failed');
    return;
  }
  scene.setTerraformingLevel(props.greening);
  scene.setFields(props.fields, props.tilesHidden);
  scene.setScale(props.scale);
  observer = new IntersectionObserver((entries) => scene?.setVisible(entries[entries.length - 1].isIntersecting));
  observer.observe(canvas.value);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  scene?.dispose();
  scene = undefined;
});

watch(() => props.greening, (greening) => scene?.setTerraformingLevel(greening));
watch([() => props.fields, () => props.tilesHidden], ([fields, tilesHidden]) => scene?.setFields(fields, tilesHidden));
watch(() => props.scale, (scale) => scene?.setScale(scale));
watch(() => getPreferences().desktop_animations, (isAnimated) => scene?.setAnimated(isAnimated));
</script>

<style scoped>
.mars-map-3d {
  position: absolute;
  max-width: none;
  pointer-events: none;
}
</style>
