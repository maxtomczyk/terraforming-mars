<template>
  <div class="map-space" :class="{'map-space--on-relief': relief !== undefined}">
    <svg v-if="hex !== undefined" class="map-space-hex" viewBox="-32 -37 64 74" aria-hidden="true" data-test="hex">
      <template v-if="relief === undefined">
        <path d="M0-37l32 18.5v37L0 37l-32-18.5v-37z"
          :class="{'map-space-reserved': hex.border === undefined}"
          :fill="hex.fill"
          :fill-opacity="hex.opacity" />
        <image v-if="hex.border !== undefined" :href="hex.border" x="-34" y="-38.5" width="68" height="77" preserveAspectRatio="none" />
      </template>
      <template v-if="showSymbol">
        <image v-if="hex.symbol === 'city'"
          href="assets/tiles/city.png" x="-24" y="-27.5" width="48" height="55" opacity=".45" data-test="city" />
        <!-- The volcano is one picture in a sheet of many. -->
        <svg v-else-if="hex.symbol === 'volcano'"
          x="-20" y="-23" width="40" height="46" viewBox="246 25 47 54" data-test="volcano">
          <image href="assets/board_icons.png" width="630" height="150" />
        </svg>
      </template>
    </svg>
    <div class="map-space-content">
      <BoardSpaceTile v-if="space.tileType !== undefined && !tilesHidden" class="map-space-tile" :space="space" :aresExtension="aresExtension" />
      <Bonus v-if="showBonus" class="map-space-bonuses" :bonus="space.bonus" />
      <template v-if="!tilesHidden">
        <div v-if="space.gagarin !== undefined" class="gagarin" :class="{visited: space.gagarin !== 0}" data-test="gagarin"></div>
        <div v-if="space.cathedral" class="board-cube--cathedral" data-test="cathedral"></div>
        <div v-if="space.nomads" class="board-cube--nomad" data-test="nomads"></div>
        <BoardSpaceCube v-if="space.cube !== undefined" class="map-space-cube" :cube="space.cube" />
        <UndergroundToken v-if="claimedToken !== undefined" :token="claimedToken" location="board" />
        <div v-if="space.excavator !== undefined"
          :class="'underground-excavator underground-excavator--' + space.excavator"
          data-test="excavator"></div>
        <div v-if="space.spaceType === SpaceType.DEFLECTION_ZONE"
          class="map-space-shield board-space-type-deflection-zone"
          data-test="deflection-zone"></div>
        <PlayerShape v-if="space.color !== undefined && showOwner" class="map-space-owner" :color="space.color" data-test="owner" />
      </template>
    </div>
    <div v-if="hasOxygenSign" class="map-space-content map-space-oxygen" data-test="oxygen"></div>
  </div>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import Bonus from '@/client/components/Bonus.vue';
import BoardSpaceCube from '@/client/components/board/BoardSpaceCube.vue';
import BoardSpaceTile from '@/client/components/board/BoardSpaceTile.vue';
import {BoardAdapter} from '@/client/components/desktop/map3d/BoardAdapter';
import PlayerShape from '@/client/components/desktop/PlayerShape.vue';
import UndergroundToken from '@/client/components/underworld/UndergroundToken.vue';
import {SpaceType} from '@/common/boards/SpaceType';
import {SpaceModel} from '@/common/models/SpaceModel';
import {TileType} from '@/common/TileType';
import {ClaimedToken} from '@/common/underworld/UnderworldPlayerData';

/** The look of an empty space. */
type Hex = {
  fill: string;
  opacity: number;
  /** Picture of the border. `undefined` for a dashed line. */
  border?: string;
  symbol?: 'volcano' | 'city';
};

const LAND: Hex = {fill: '#3a1520', opacity: .45, border: 'assets/hex_white.png'};
const NOCTIS: Hex = {...LAND, fill: '#fff', opacity: .4};
const VOLCANIC: Hex = {...LAND, border: 'assets/hex_volcanic.png', symbol: 'volcano'};
const OCEAN: Hex = {fill: '#1f4a66', opacity: .8, border: 'assets/hex_blue.png'};
const COVE: Hex = {...LAND, border: 'assets/pathfinders/cove.png'};
const VOLCANIC_COVE: Hex = {...LAND, border: 'assets/pathfinders/volcanic-cove.png'};
/** Reserved for a city that is not on Mars. */
const OFF_BOARD: Hex = {fill: 'none', opacity: 1, symbol: 'city'};

const props = defineProps<{
  space: SpaceModel;
  /** True when the game uses the Ares expansion, which has its own tiles with adjacency bonuses. */
  aresExtension: boolean;
  /** True to show the space as it was before anything was placed on it. */
  tilesHidden?: boolean;
  /**
   * What the 3D map draws below this space, which is then left out here. `undefined` on the flat map.
   *
   * That is the `ground` with its bonuses, or a `modelled` tile with its owner. The tooltips stay here, with all that
   * the 3D map can't draw. This needs two CSS variables: `--map-flat` is the transform that lays an element on the
   * ground, and `--map-upright` is the scale of an element that faces the player.
   */
  relief?: 'ground' | 'modelled';
}>();

/** `undefined` for a space that is not part of the map. */
const hex = computed((): Hex | undefined => {
  const {spaceType, highlight} = props.space;
  switch (spaceType) {
  case SpaceType.RESTRICTED: return undefined;
  case SpaceType.OCEAN: return OCEAN;
  case SpaceType.COLONY: return OFF_BOARD;
  case SpaceType.COVE: return highlight === 'volcanic' ? VOLCANIC_COVE : COVE;
  default:
    switch (highlight) {
    case 'volcanic': return VOLCANIC;
    case 'noctis': return NOCTIS;
    default: return LAND;
    }
  }
});

const isEmpty = computed(() => props.tilesHidden || (props.space.tileType === undefined && props.space.cube === undefined));
const showBonus = computed(() => isEmpty.value && props.space.bonus.length > 0 &&
  (props.relief === undefined || !BoardAdapter.drawsBonuses(props.space.bonus)));
/** The symbol would be behind the bonuses. The colour of the hex says the same. */
const showSymbol = computed(() => isEmpty.value && !showBonus.value && props.relief === undefined);
const showOwner = computed(() => props.relief === undefined || props.space.color === undefined || !BoardAdapter.drawsOwner(props.space.color));

/** The sign sticks out of the hex. It is shown again above all tiles, because the next tile covers part of it. */
const hasOxygenSign = computed(() => !props.tilesHidden && props.relief === undefined && props.space.tileType === TileType.GREENERY);

const claimedToken = computed((): ClaimedToken | undefined => {
  const token = props.space.undergroundResource;
  return token === undefined ? undefined : {token, shelter: false, active: false};
});
</script>

<style scoped>
/*
 * One px is one unit of `BoardLayout`. The map scales as a whole.
 *
 * This element has no `z-index`, so that everything on the hexes is above all hexes. Tiles are wider than their hex.
 */
.map-space {
  position: relative;
  width: 64px;
  height: 74px;
}

.map-space-hex {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.map-space-reserved {
  stroke: var(--ink);
  stroke-width: 2;
  stroke-dasharray: 5 4;
}

/* The existing tiles and markers are made for a hex of 46 by 51 px. */
.map-space-content {
  position: absolute;
  z-index: 1;
  top: 11.5px;
  left: 9px;
  width: 46px;
  height: 51px;
  transform: scale(1.5);
}

.map-space-tile,
.map-space-cube,
.map-space-shield {
  position: absolute;
  top: 0;
  left: 0;
  clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%);
}

/* The common tiles have pictures that stay sharp on a large map. */
.map-space-tile.board-space-tile--ocean,
.map-space-tile.board-space-tile--greenery,
.map-space-oxygen::after,
.map-space-tile.board-space-tile--city {
  top: -1.2px;
  height: 53.4px;
  background: center / contain no-repeat;
  clip-path: none;
}

.map-space-tile.board-space-tile--ocean {
  background-image: url(/assets/tiles/ocean.png);
}

/* The oxygen sign sticks out on the right. */
.map-space-tile.board-space-tile--greenery,
.map-space-oxygen::after {
  width: 55px;
  background-image: url(/assets/tiles/greenery.png);
}

/* Above the tiles of all spaces, which are at 1. */
.map-space-oxygen {
  z-index: 2;
  pointer-events: none;
}

/* The same picture in the same place, cut to the sign. */
.map-space-oxygen::after {
  content: '';
  position: absolute;
  left: 0;
  clip-path: circle(8.2px at 46.3px 13.3px);
}

.map-space-tile.board-space-tile--city {
  background-image: url(/assets/tiles/city.png);
}

/*
 * Moves the bonuses to the centre of the hex. They are made for a hex that is higher up.
 *
 * With `scale(1.5)` of the content, an icon is 24 px wide. All bonuses of all boards stay inside the outline.
 */
.map-space-bonuses {
  position: absolute;
  inset: 0;
  transform: translate(1px, 2.5px);
}

/* The third icon is below the others. */
.map-space-bonuses:has(:deep(.board-space-bonus-pos--3)) {
  transform: translate(1px, -.5px);
}

.map-space-bonuses :deep(.board-space-bonus-pos--only) {
  transform: scale(1.2);
}

/* These are larger than the other icons, so they need their own place to be in the centre. */
.map-space-bonuses :deep(.board-space-bonus--energy-production) {
  margin: 13px 0 0 12px;
}

/* The ocean is smaller than on the old board, but its price is larger, to be readable. */
.map-space-bonuses :deep(.board-space-bonus--bonusocean) {
  height: 22px;
  margin: 12px 0 0 4.5px;
  background-position: left, right;
  background-size: 19px, 14px;
}

.map-space-bonuses :deep(.board-space-bonus--bonustemperature4mc),
.map-space-bonuses :deep(.board-space-bonus--colony) {
  width: 34px;
  height: 22px;
  margin: 12px 0 0 5px;
  background-size: 34px 22px;
}

/* Left of the bottom corner, which the oxygen sign of a greenery below covers. */
.map-space-owner {
  position: absolute;
  z-index: 3;
  top: 26.5px;
  left: 6.5px;
  width: 16px;
  height: 16px;
  filter: drop-shadow(0 0 1px var(--ink));
}

/*
 * On the 3D map, icons and markers face the player, so they stay readable. The hex and the tile lie on the ground. They
 * are not visible, but show the tooltip where the player points at the space.
 */
.map-space--on-relief {
  pointer-events: none;
}

.map-space--on-relief .map-space-hex {
  clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%);
  transform: var(--map-flat);
  pointer-events: auto;
}

.map-space--on-relief .map-space-content {
  transform: scale(calc(1.5 * var(--map-upright)));
}

/* In the front of the hex, like the signs that the 3D map draws. */
.map-space--on-relief .map-space-owner {
  top: 30.5px;
  left: 15px;
}

/* This takes back the scale of the content around it. */
.map-space--on-relief .map-space-tile {
  background: none;
  clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%);
  transform: scale(calc(1 / var(--map-upright))) var(--map-flat);
  pointer-events: auto;
}
</style>
