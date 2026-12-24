<template>
  <section class="off-board-strip" :aria-label="$t('Spaces outside the map')">
    <ul v-for="(corner, index) in corners" :key="index" class="off-board-corner">
      <li v-for="space in corner" :key="space.id" class="off-board-space">
        <MapSpace :space="space" :aresExtension="aresExtension" :tilesHidden="tilesHidden" />
        <span class="off-board-name" data-test="name">{{ $t(nameOf(space)) }}</span>
        <SpaceTarget v-if="selectableSpaces?.has(space.id)"
          class="off-board-target"
          :label="$t(nameOf(space))"
          :selected="space.id === selectedSpace"
          @click="emit('select', space.id)" />
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import MapSpace from '@/client/components/desktop/MapSpace.vue';
import SpaceTarget from '@/client/components/desktop/SpaceTarget.vue';
import {expansionSpaceColonies} from '@/common/boards/expansionSpaceColonies';
import {SpaceName} from '@/common/boards/SpaceName';
import {CardName} from '@/common/cards/CardName';
import {SpaceModel} from '@/common/models/SpaceModel';
import {SpaceId} from '@/common/Types';

/** Every space is reserved for the city of one card, and has the name of that card. */
const NAMES: ReadonlyMap<SpaceId, CardName> = new Map<SpaceId, CardName>([
  [SpaceName.GANYMEDE_COLONY, CardName.GANYMEDE_COLONY],
  [SpaceName.PHOBOS_SPACE_HAVEN, CardName.PHOBOS_SPACE_HAVEN],
  ...expansionSpaceColonies.map(({name, card}) => [name, card] as const),
]);

const props = defineProps<{
  /** The spaces that are not on the map, as in `BoardLayout.offBoard`. */
  spaces: ReadonlyArray<SpaceModel>;
  /** True when the game uses the Ares expansion. */
  aresExtension: boolean;
  /** True to show the spaces without their cities. */
  tilesHidden?: boolean;
  /** Spaces the player may choose now. May include spaces that are not in the strip. */
  selectableSpaces?: ReadonlySet<SpaceId>;
  /** The space marked as chosen. */
  selectedSpace?: SpaceId;
}>();

const emit = defineEmits<{
  select: [spaceId: SpaceId];
}>();

/** The spaces above and below the widest row of the map, which leaves no room beside it. */
const corners = computed(() => {
  const half = Math.ceil(props.spaces.length / 2);
  return [props.spaces.slice(0, half), props.spaces.slice(half)];
});

function nameOf(space: SpaceModel): string {
  return NAMES.get(space.id) ?? space.id;
}
</script>

<style scoped>
/* One px is one unit of `BoardLayout`, which makes room for the columns. The map scales as a whole. */
.off-board-strip {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
}

/* Fills the column next to the planet first. */
.off-board-corner {
  display: grid;
  grid-auto-flow: column;
  grid-template-rows: repeat(2, auto);
  grid-auto-columns: 100px;
  row-gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.off-board-space {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  margin: 0;
}

.off-board-name {
  color: var(--ink);
  font-size: 16px;
  line-height: 1.1;
  text-align: center;
  /* A long name reaches over the bright edge of the planet. */
  text-shadow: 0 0 2px var(--panel), 0 0 4px var(--panel), 0 0 6px var(--panel);
}

.off-board-target {
  position: absolute;
  z-index: 2;
  top: 0;
  left: 50%;
  margin-left: -32px;
}
</style>
