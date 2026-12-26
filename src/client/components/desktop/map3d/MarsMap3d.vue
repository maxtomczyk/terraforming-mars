<template>
  <div ref="anchor" class="mars-map-3d-anchor" aria-hidden="true">
    <Teleport :to="backdrop" :disabled="backdrop === undefined">
      <div ref="container" class="mars-map-3d" :style="{height}" data-test="planet"></div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue';
import {BoardField} from '@/client/components/desktop/BoardLayout';
import {BoardAdapter, Place} from '@/client/components/desktop/map3d/BoardAdapter';
import {BoardScene} from '@/client/components/desktop/map3d/BoardScene';
import {getPreferences} from '@/client/utils/PreferencesManager';
import {Color} from '@/common/Color';
import {SpaceId} from '@/common/Types';

type Size = {width: number, height: number};

/**
 * The planet of the 3D map, with everything that stands on it.
 *
 * Only a picture. What the player reads and focuses is in `MarsMap`, above it.
 */
const props = defineProps<{
  /** The spaces on Mars. */
  fields: ReadonlyArray<BoardField>;
  /** From 0, red and dusty, to 1, fully green. */
  greening: number;
  /** True to leave out the tiles. */
  tilesHidden: boolean;
  /** Size of the map on screen, in CSS pixels. Nothing is drawn while it is 0. */
  region: Size;
  /** Size of the flat map, in units of `BoardLayout`. */
  mapSize: Size;
  /** Spaces to mark. May include spaces that are not on Mars. */
  selectableSpaces?: ReadonlySet<SpaceId>;
  /** Where the planet goes, from its top to below the map. `undefined` to stay inside the map. */
  backdrop?: HTMLElement;
}>();

const emit = defineEmits<{
  /** The first picture is on screen. */
  ready: [];
  /** The spaces are at new places, in CSS pixels from the corner of the map. */
  placed: [places: ReadonlyMap<SpaceId, Place>];
  /** The map can't be shown in 3D, or can't any more. */
  failed: [];
}>();

const spaces = computed(() => props.fields.map(({space}) => space));

const anchor = ref<HTMLElement>();
const container = ref<HTMLElement>();
/** `undefined` for the height of the map. */
const height = ref<string>();

// Not reactive. Vue would wrap every object of the scene, which is slow, and breaks some of them.
let scene: BoardScene | undefined;
/** From the corner of the container to that of the map. */
let offset = {x: 0, y: 0};

function fail(reason: unknown) {
  console.warn('Cannot show the map in 3D.', reason);
  emit('failed');
}

function updateState() {
  if (container.value === undefined) {
    return;
  }
  if (!BoardAdapter.supports(spaces.value)) {
    fail('This board, or a tile on it, has no 3D model.');
    return;
  }
  // Only now, so that a map without 3D takes no graphics context.
  scene ??= new BoardScene(container.value, {onReady: () => emit('ready'), onPlaced, onFailed: fail});
  const style = window.getComputedStyle(container.value);
  const paint = (color: Color) => style.getPropertyValue(`--player-${color}`).trim();
  scene.setState(BoardAdapter.state(spaces.value, props.greening, props.tilesHidden, paint));
}

function updateView() {
  const {width, height: regionHeight} = props.region;
  if (scene === undefined || anchor.value === undefined || width === 0 || regionHeight === 0) {
    return;
  }
  if (props.backdrop !== undefined) {
    const map = anchor.value.getBoundingClientRect();
    const backdrop = props.backdrop.getBoundingClientRect();
    offset = {x: map.left - backdrop.left, y: map.top - backdrop.top};
    // There is a gap between the map and the hand.
    height.value = `calc(${offset.y + regionHeight}px + var(--gap))`;
  }
  const {x, y, scale} = BoardAdapter.view(props.region, props.mapSize, BoardAdapter.rowLengths(spaces.value).length);
  scene.setView({x: x + Math.round(offset.x), y: y + Math.round(offset.y), scale});
}

function updateHighlight() {
  scene?.setHighlight(spaces.value.map(({id}) => id).filter((id) => props.selectableSpaces?.has(id)));
}

function onPlaced(places: ReadonlyMap<SpaceId, Place>) {
  emit('placed', new Map(Array.from(places, ([id, place]) => [id, {...place, x: place.x - offset.x, y: place.y - offset.y}])));
}

onMounted(() => {
  try {
    updateState();
  } catch (err) {
    fail(err);
    return;
  }
  scene?.setAnimated(getPreferences().desktop_animations);
  updateHighlight();
  updateView();
});

onBeforeUnmount(() => {
  scene?.dispose();
  scene = undefined;
});

watch([spaces, () => props.greening, () => props.tilesHidden], updateState);
watch([spaces, () => props.selectableSpaces], updateHighlight);
watch(() => getPreferences().desktop_animations, (isAnimated) => scene?.setAnimated(isAnimated));
watch([() => props.region, () => props.mapSize], updateView, {flush: 'post'});

defineExpose({
  /** The space at a point of the window. `undefined` outside the board, and before the map is ready. */
  pick: (clientX: number, clientY: number): SpaceId | undefined => scene?.pick(clientX, clientY),
});
</script>

<style scoped>
.mars-map-3d-anchor {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.mars-map-3d {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
