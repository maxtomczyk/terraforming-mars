<template>
  <div class="desktop-colonies">
    <div class="desktop-lead desktop-colonies-line" data-test="ships">
      {{ $t('Trade ships left:') }}
      <span v-for="{color, count, label} in ships"
        :key="color"
        class="desktop-colonies-player"
        role="img"
        :aria-label="label"
        :title="label"
        data-test="ship-count">
        <PlayerShape :color="color" />
        {{ count }}
      </span>
    </div>
    <p v-if="raisesTrack" class="desktop-lead" data-test="track-note">{{ $t('Your cards move the marker up before you trade, so you may get more.') }}</p>
    <div v-if="fees.length > 0" class="desktop-colonies-line" role="group" :aria-label="$t('Pay trade fee')" data-test="fees">
      <span v-if="fees.length === 1" class="desktop-lead">{{ fees[0] }}</span>
      <template v-else>
        <button v-for="(text, index) in fees"
          :key="index"
          type="button"
          class="desktop-section"
          :aria-pressed="index === fee"
          data-test="fee"
          @click="chosenFee = index">{{ text }}</button>
      </template>
    </div>
    <div v-for="row in rows" :key="row.name" class="desktop-item" :data-test="row.name">
      <div class="desktop-row">
        <img class="desktop-colonies-image" :src="row.image" alt="">
        <div class="desktop-row-text">
          <h3 class="desktop-row-title">{{ row.title }}</h3>
          <div data-test="bonus">{{ $t('Trade bonus') }}: {{ row.bonus }}</div>
          <div v-if="!row.isActive" data-test="inactive">{{ $t('Opens when someone plays a card that can hold its resources') }}</div>
          <div class="desktop-colonies-slots">
            <span v-for="(color, index) in row.owners"
              :key="index"
              class="desktop-colonies-slot"
              role="img"
              :aria-label="nameOf(color)"
              :title="nameOf(color)"
              data-test="owner"><PlayerShape :color="color" /></span>
            <span v-for="index in row.freeSlots"
              :key="index"
              class="desktop-colonies-slot desktop-colonies-slot--free"
              role="img"
              :aria-label="$t('Free space')"
              :title="$t('Free space')"
              data-test="free"></span>
          </div>
          <div v-if="row.visitors.length > 0" class="desktop-colonies-line" data-test="visitors">
            {{ $t('Trade ship here:') }}
            <span v-for="(color, index) in row.visitors" :key="index" class="desktop-colonies-player">
              <PlayerShape :color="color" />
              {{ nameOf(color) }}
            </span>
          </div>
        </div>
        <img v-if="row.icon !== undefined" class="desktop-row-icon" :src="row.icon" alt="">
        <button v-if="row.isActive && thisPlayer !== undefined"
          type="button"
          class="desktop-row-button"
          :disabled="row.blocked !== undefined"
          :title="row.blocked ?? fees[fee]"
          :aria-label="`${row.title}: ${[$t('Trade'), row.blocked ?? fees[fee]].join(', ')}`"
          data-test="button"
          @click="tradeWith(row.name)">{{ $t('Trade') }}</button>
      </div>
      <details class="desktop-lead desktop-colonies-details">
        <summary>{{ $t('Track and other bonuses') }}</summary>
        <Colony class="desktop-colonies-card" :colony="row.colony" :active="row.isActive" />
      </details>
    </div>
  </div>
</template>

<script setup lang="ts">
import {computed, ref, watch} from 'vue';
import {getColonyOrThrow} from '@/client/colonies/ClientColonyManifest';
import Colony from '@/client/components/colonies/Colony.vue';
import {ActionBlocker} from '@/client/components/desktop/ActionBlocker';
import {ActionMenu} from '@/client/components/desktop/ActionMenu';
import {DesktopView} from '@/client/components/desktop/DesktopView';
import PlayerShape from '@/client/components/desktop/PlayerShape.vue';
import {$t, translateTextWithParams} from '@/client/directives/i18n';
import {CardName} from '@/common/cards/CardName';
import {ColonyBenefit} from '@/common/colonies/ColonyBenefit';
import {ColonyMetadata} from '@/common/colonies/ColonyMetadata';
import {ColonyName} from '@/common/colonies/ColonyName';
import {Color} from '@/common/Color';
import {MAX_COLONIES_PER_TILE} from '@/common/constants';
import {InputResponse} from '@/common/inputs/InputResponse';
import {ColonyModel} from '@/common/models/ColonyModel';
import {OrOptionsModel, SelectColonyModel} from '@/common/models/PlayerInputModel';
import {Resource} from '@/common/Resource';

type Row = {
  name: ColonyName,
  colony: ColonyModel,
  image: string,
  /** Translated. */
  title: string,
  /** What a trade gives with the marker where it is, translated. */
  bonus: string,
  /** The image of what a trade gives. `undefined` when there is none. */
  icon: string | undefined,
  /** False when nobody can use the colony tile yet. */
  isActive: boolean,
  owners: ReadonlyArray<Color>,
  freeSlots: number,
  /** The owners of the trade ships on the tile, once per ship. */
  visitors: ReadonlyArray<Color>,
  /** Why this player can't trade here now, translated. `undefined` when they can. */
  blocked: string | undefined,
};

/** The rest of the images are JPEGs. */
const PNG_IMAGES: ReadonlySet<ColonyName> = new Set([
  ColonyName.CALLISTO,
  ColonyName.CERES,
  ColonyName.ENCELADUS,
  ColonyName.EUROPA,
]);

const RESOURCE_ICONS: Readonly<Record<Resource, string>> = {
  megacredits: 'assets/resources/megacredit.png',
  steel: 'assets/resources/steel.png',
  titanium: 'assets/resources/titanium.png',
  plants: 'assets/resources/plant.png',
  energy: 'assets/resources/power.png',
  heat: 'assets/resources/heat.png',
};

/** What the World Government does on Terra, by the quantity on the track. */
const WORLD_GOVERNMENT_BONUSES: ReadonlyArray<string> = [
  'The World Government raises the temperature',
  'The World Government raises the oxygen level',
  'The World Government places an ocean',
];

/** Cards that move the marker up before their owner trades. The server doesn't send by how much. */
const TRACK_CARDS: ReadonlySet<CardName> = new Set([
  CardName.TRADE_ENVOYS,
  CardName.TRADING_COLONY,
  CardName.L1_TRADE_TERMINAL,
]);

const props = defineProps<{
  playerView: DesktopView;
}>();

const emit = defineEmits<{
  /** The answer to the action menu. */
  respond: [response: InputResponse];
}>();

/** Index of the fee the player chose. `undefined` until they choose one. */
const chosenFee = ref<number>();

const thisPlayer = computed(() => props.playerView.thisPlayer);
const trade = computed(() => ActionMenu.from(props.playerView.waitingFor)?.get('trade'));
const blocked = computed(() => ActionBlocker.reason(props.playerView));

const feeInput = computed(() => trade.value?.input.options.find((input): input is OrOptionsModel => input.type === 'or'));
const colonyInput = computed(() => trade.value?.input.options.find((input): input is SelectColonyModel => input.type === 'colony'));

/** The ways to pay for a trade, translated. Empty when the server doesn't offer a trade, because only then it sends them. */
const fees = computed((): ReadonlyArray<string> => (feeInput.value?.options ?? []).map((option) => $t(option.title)));
/** Index of the selected fee. As in the original form, one is selected from the start. */
const fee = computed((): number => chosenFee.value ?? feeInput.value?.initialIdx ?? 0);

const raisesTrack = computed(() => thisPlayer.value?.tableau.some((card) => TRACK_CARDS.has(card.name)) === true);

const ships = computed(() => props.playerView.players.map(({color, fleetSize, tradesThisGeneration}) => {
  // Some cards block trading by counting more trades than there are ships.
  const count = Math.max(0, fleetSize - tradesThisGeneration);
  return {color, count, label: `${nameOf(color)}: ${count}`};
}));

const rows = computed((): ReadonlyArray<Row> => props.playerView.game.colonies.map((colony) => {
  const {name, isActive, colonies, visitors, trackPosition} = colony;
  const metadata = getColonyOrThrow(name);
  return {
    name,
    colony,
    image: imageOf(name),
    title: $t(name),
    bonus: bonusOf(metadata, trackPosition),
    icon: iconOf(metadata, trackPosition),
    isActive,
    owners: colonies,
    freeSlots: Math.max(0, MAX_COLONIES_PER_TILE - colonies.length),
    visitors,
    blocked: blockedReason(colony),
  };
}));

function nameOf(color: Color): string {
  return color === thisPlayer.value?.color ?
    $t('You') :
    props.playerView.players.find((player) => player.color === color)?.name ?? color;
}

function imageOf(name: ColonyName): string {
  // The second version of a colony is the same moon.
  const image = name.replace(/ II$/, '').toLowerCase();
  return `assets/colonies-planets/${image}.${PNG_IMAGES.has(name) ? 'png' : 'jpg'}`;
}

/** The resource a trade gives at `position`. `undefined` when it gives something else. */
function resourceAt({trade}: ColonyMetadata, position: number): Resource | undefined {
  return Array.isArray(trade.resource) ? trade.resource[position] : trade.resource;
}

function bonusOf(metadata: ColonyMetadata, position: number): string {
  const {type, quantity, description} = metadata.trade;
  const count = String(quantity[position]);
  const resource = resourceAt(metadata, position);
  const resourceName = resource === Resource.MEGACREDITS ? 'M€' : String(resource);
  switch (type) {
  // The descriptions of these refer to the drawing of the track.
  case ColonyBenefit.GAIN_PRODUCTION:
    return translateTextWithParams('Gain ${0} ${1} production', [count, resourceName]);
  case ColonyBenefit.STEAL_RESOURCES:
    return translateTextWithParams('Steal ${0} ${1}', [count, resourceName]);
  case ColonyBenefit.WGT_RAISE_GLOBAL_PARAMETER:
    return $t(WORLD_GOVERNMENT_BONUSES[quantity[position]]);
  default:
    // The others have an "n" for the quantity.
    return translateTextWithParams(description.replace(/\bn\b/i, '$${0}'), [count]);
  }
}

function iconOf(metadata: ColonyMetadata, position: number): string | undefined {
  const resource = resourceAt(metadata, position);
  if (resource !== undefined) {
    return RESOURCE_ICONS[resource];
  }
  switch (metadata.trade.type) {
  case ColonyBenefit.ADD_RESOURCES_TO_CARD: return `assets/resources/${metadata.cardResource?.toLowerCase()}.png`;
  case ColonyBenefit.ADD_RESOURCES_TO_VENUS_CARD: return 'assets/resources/wild.png';
  case ColonyBenefit.DRAW_CARDS:
  case ColonyBenefit.DRAW_CARDS_AND_KEEP_ONE: return 'assets/resources/card.png';
  case ColonyBenefit.GAIN_TR: return 'assets/resources/tr.png';
  case ColonyBenefit.PLACE_DELEGATES: return 'assets/misc/delegate.png';
  default: return undefined;
  }
}

function blockedReason({name, visitors}: ColonyModel): string | undefined {
  // Unlike the other reasons, this one lasts until the next generation.
  if (visitors.length > 0) {
    return $t('A trade ship is already here');
  }
  if (blocked.value !== undefined) {
    return $t(blocked.value);
  }
  if (thisPlayer.value !== undefined && thisPlayer.value.fleetSize <= thisPlayer.value.tradesThisGeneration) {
    return $t('You have no trade ships left');
  }
  // Provisional: Q6. The server doesn't say why it does not offer a trade.
  const isOffered = fees.value.length > 0 && colonyInput.value?.coloniesModel.some((colony) => colony.name === name) === true;
  return isOffered ? undefined : $t('Not available now');
}

/** Sends the selected fee and the colony as one answer. */
function tradeWith(colonyName: ColonyName) {
  if (trade.value === undefined) {
    return;
  }
  // The server reads the responses in the order of its options.
  const responses = trade.value.input.options.map((input): InputResponse => input.type === 'colony' ?
    {type: 'colony', colonyName} :
    {type: 'or', index: fee.value, response: {type: 'option'}});
  emit('respond', trade.value.respond({type: 'and', responses}));
}

// The server gives every prompt its own `requestId`. The next one may offer other fees.
watch(() => props.playerView.requestId, () => {
  chosenFee.value = undefined;
});
</script>

<style scoped>
.desktop-colonies {
  display: flex;
  flex-direction: column;
  gap: .35rem;
}

.desktop-colonies-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .15rem .6rem;
}

.desktop-colonies-player {
  display: flex;
  align-items: center;
  gap: .25rem;
  color: var(--ink);
}

.desktop-colonies-player svg,
.desktop-colonies-slot svg {
  flex: none;
  width: var(--i-own);
  height: var(--i-own);
}

.desktop-colonies-image {
  flex: none;
  width: 3.6rem;
  height: 3.6rem;
  border-radius: 50%;
  object-fit: cover;
}

.desktop-colonies-slots {
  display: flex;
  flex-wrap: wrap;
  gap: .25rem;
  margin-top: .25rem;
}

.desktop-colonies-slot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.65rem;
  height: 1.65rem;
  border-radius: .3rem;
  background: var(--panel);
}

.desktop-colonies-slot--free {
  background: none;
  box-shadow: inset 0 0 0 1px var(--mut);
}

.desktop-colonies-details {
  padding: 0 .6rem .3rem;
}

/* Made for a full page. */
.desktop-colonies-card {
  zoom: .7;
}
</style>
