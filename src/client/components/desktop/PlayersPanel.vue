<template>
  <section class="desktop-standings" :aria-label="$t(SECTIONS[section])">
    <div class="desktop-sections">
      <button v-for="(name, key) in SECTIONS"
        :key="key"
        type="button"
        class="desktop-section"
        :aria-pressed="key === section"
        :data-test="`section-${key}`"
        @click="section = key">{{ $t(name) }}</button>
    </div>

    <!-- The key makes every section start at the top. -->
    <div :key="section"
      ref="content"
      class="desktop-standings-content desktop-list"
      :class="{'desktop-list--more-before': cue.before, 'desktop-list--more-after': cue.after}"
      data-test="standings">
      <GameLogList v-if="section === 'log'" :playerView="playerView" :log="log" @spaceClicked="emit('spaceClicked', $event)" />

      <template v-else-if="section === 'cards'">
        <div class="desktop-sections desktop-list-head" role="group" :aria-label="$t('Players')">
          <button v-for="{player, name} in columns"
            :key="player.color"
            type="button"
            class="desktop-section desktop-standings-player"
            :aria-pressed="player.color === cardOwner?.color"
            :data-test="`cards-${player.color}`"
            @click="chosenOwner = player.color">
            <PlayerShape :color="player.color" />
            {{ name }}
          </button>
        </div>
        <template v-if="cardOwner !== undefined">
          <a v-if="cardOwner.discordId !== undefined"
            class="desktop-lead desktop-standings-link"
            :href="'https://discord.com/users/' + encodeURIComponent(cardOwner.discordId)"
            target="_blank"
            rel="noopener"
            data-test="discord">{{ $t('Discord profile') }}</a>
          <p v-if="cardOwner.alliedParty !== undefined" class="desktop-lead" data-test="allied-party">{{ alliedPartyOf(cardOwner.alliedParty) }}</p>
          <!-- The key closes the card that is shown in full. -->
          <PlayedCardList :key="cardOwner.color" :player="cardOwner" filter="all" :wide="wide" />
        </template>
      </template>

      <template v-else>
        <p v-if="section === 'results'" class="desktop-lead" data-test="turn-order">{{ turnOrder }}</p>
        <template v-if="section === 'tags'">
          <p v-for="{color, text} in discounts" :key="color" class="desktop-lead desktop-standings-player" :data-test="`discounts-${color}`">
            <PlayerShape :color="color" />
            {{ text }}
          </p>
        </template>
        <table class="desktop-standings-table" :aria-label="$t(SECTIONS[section])">
          <thead>
            <tr>
              <td class="desktop-list-head"></td>
              <th v-for="{player, name} in columns" :key="player.color" class="desktop-list-head" scope="col" :title="name" data-test="player">
                <PlayerShape :color="player.color" />
                <span class="desktop-standings-name">{{ name }}</span>
              </th>
            </tr>
          </thead>
          <tbody v-if="section === 'resources'">
            <tr v-for="{type, icon, name, cells} in resourceRows" :key="type" :data-test="type">
              <th scope="row"><img class="desktop-standings-icon" :src="icon" alt="">{{ name }}</th>
              <td v-for="({amount, production, shield, productionShield, value}, index) in cells" :key="index">
                <div class="desktop-standings-line">
                  <span class="desktop-standings-amount" data-test="amount">{{ amount }}</span>
                  <img v-if="shield !== undefined"
                    class="desktop-standings-shield"
                    :src="shield.icon"
                    :alt="$t(shield.text)"
                    :title="$t(shield.text)"
                    data-test="protection">
                </div>
                <div class="desktop-standings-line">
                  <span class="desktop-standings-production" :title="$t('Production count')" data-test="production">{{ production }}</span>
                  <img v-if="productionShield !== undefined"
                    class="desktop-standings-shield"
                    :src="productionShield.icon"
                    :alt="$t(productionShield.text)"
                    :title="$t(productionShield.text)"
                    data-test="production-protection">
                </div>
                <div v-if="value !== undefined"
                  class="desktop-standings-note"
                  :title="translateTextWithParams('Worth ${0} M€ each', [String(value)])"
                  data-test="value">{{ value }} M€</div>
              </td>
            </tr>
          </tbody>
          <tbody v-else>
            <tr v-for="{key, icon, label, cells} in section === 'tags' ? tagRows : resultRows" :key="key" :data-test="key">
              <th scope="row">
                <img v-if="icon !== undefined" class="desktop-standings-icon" :src="icon" alt="">
                <span v-else class="desktop-standings-icon desktop-standings-points" aria-hidden="true">{{ $t('VP') }}</span>
                <span class="desktop-standings-label">{{ label }}</span>
              </th>
              <td v-for="({text, kind, detail}, index) in cells" :key="index" :class="kind !== undefined && `desktop-standings-${kind}`">
                <span data-test="value">{{ text }}</span>
                <template v-if="detail !== undefined">
                  <div v-if="detail.discount > 0"
                    class="desktop-standings-note"
                    :title="translateTextWithParams('These cards cost ${0} M€ less', [String(detail.discount)])"
                    data-test="discount">−{{ detail.discount }} M€</div>
                  <div v-if="detail.points > 0 || detail.halfPoints > 0 || detail.asterisk"
                    class="desktop-standings-note"
                    :title="$t('Points for each')"
                    data-test="points"><PointsPerTag :points="detail" /> {{ $t('VP') }}</div>
                  <img v-if="detail.substitution !== undefined"
                    class="desktop-standings-shield"
                    :src="`assets/tags/${detail.substitution}.png`"
                    :alt="translateTextWithParams('Also counts: ${0}', [detail.substitution])"
                    :title="translateTextWithParams('Also counts: ${0}', [detail.substitution])"
                    data-test="substitution">
                </template>
              </td>
            </tr>
          </tbody>
        </table>
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
import {computed, ref} from 'vue';
import {SpecialTags} from '@/client/cards/SpecialTags';
import {DesktopView} from '@/client/components/desktop/DesktopView';
import GameLogList from '@/client/components/desktop/GameLogList.vue';
import {GameLogStore} from '@/client/components/desktop/GameLogStore';
import {PanelStart} from '@/client/components/desktop/PanelTab';
import PlayedCardList from '@/client/components/desktop/PlayedCardList.vue';
import PlayerShape from '@/client/components/desktop/PlayerShape.vue';
import {ResourceSummary} from '@/client/components/desktop/ResourceSummary';
import {useScrollCue} from '@/client/components/desktop/ScrollCue';
import {getConditionalDiscounts} from '@/client/components/overview/discounts';
import PointsPerTag from '@/client/components/overview/PointsPerTag.vue';
import {InterfaceTagsType, TagDetail, TagDetails} from '@/client/components/overview/TagDetails';
import {$t, translateTextWithParams} from '@/client/directives/i18n';
import {getAgendaOrThrow} from '@/client/turmoil/ClientAgendaManifest';
import {Color} from '@/common/Color';
import {PublicPlayerModel} from '@/common/models/PlayerModel';
import {GREENERY_TILES} from '@/common/TileType';
import {SpaceId} from '@/common/Types';

type Section = 'results' | 'resources' | 'tags' | 'cards' | 'log';

/** What a table says about one player. */
type Cell = {
  text: string,
  /** `leader` when nobody has more, `hidden` when the number is a secret. */
  kind: 'leader' | 'hidden' | undefined,
  /** What depends on the number, if anything can. */
  detail: TagDetail | undefined,
};

type Row = {
  key: string,
  /** `undefined` for points, which have no image. */
  icon: string | undefined,
  /** Translated. */
  label: string,
  /** In the order of the players. */
  cells: ReadonlyArray<Cell>,
};

type RowOptions = {
  /** False when having the most is no advantage. */
  hasLeader?: boolean,
  /** In the order of the players. */
  details?: ReadonlyArray<TagDetail | undefined>,
};

/** The names of the sections, in English. */
const SECTIONS: Readonly<Record<Section, string>> = {
  results: 'Results',
  resources: 'Resources',
  tags: 'Tags',
  cards: 'Played',
  log: 'Log',
};

/** Counted like tags, but shown with the results. */
const RESULT_TAGS: ReadonlySet<InterfaceTagsType> = new Set(Object.values(SpecialTags).filter((tag) => tag !== SpecialTags.NONE));

const props = defineProps<{
  playerView: DesktopView;
  log: GameLogStore;
  /** What to open first. Later changes have no effect. */
  start?: PanelStart;
  /** True when the panel has the full width. */
  wide?: boolean;
}>();

const emit = defineEmits<{
  /** The player wants to see a space that the log mentions. */
  spaceClicked: [spaceId: SpaceId];
}>();

const section = ref<Section>(props.start === 'log' ? 'log' : 'results');
const chosenOwner = ref<Color>();
const content = ref<HTMLElement>();
const cue = useScrollCue(content);

const game = computed(() => props.playerView.game);
const players = computed((): ReadonlyArray<PublicPlayerModel> => props.playerView.players);
const columns = computed(() => players.value.map((player) => ({player, name: isThisPlayer(player) ? $t('You') : player.name})));
const turnOrder = computed(() => `${$t('Turn order')}: ${columns.value.map(({name}) => name).join(', ')}`);

/** The player whose cards are on screen. At first a rival, because the own cards have a tab too. A spectator starts with the first player. */
const cardOwner = computed((): PublicPlayerModel | undefined =>
  players.value.find(({color}) => color === chosenOwner.value) ??
  players.value.find((player) => !isThisPlayer(player)));

/** The greeneries of every player who has any. */
const greeneries = computed((): ReadonlyMap<Color, number> => {
  const counts = new Map<Color, number>();
  for (const {tileType, color, coOwner} of game.value.spaces) {
    if (tileType !== undefined && GREENERY_TILES.has(tileType)) {
      for (const owner of [color, coOwner]) {
        if (owner !== undefined) {
          counts.set(owner, (counts.get(owner) ?? 0) + 1);
        }
      }
    }
  }
  return counts;
});

/** For every player, everything that is counted like a tag. */
const tagDetails = computed(() => players.value.map((player) =>
  new Map(TagDetails.inOrder(player, game.value).map((detail) => [detail.name, detail]))));

const resultRows = computed((): ReadonlyArray<Row> => {
  const {escapeVelocity} = game.value.gameOptions;
  return [
    rowOf('tr', 'TR', 'assets/resources/tr.png', (player) => player.terraformRating),
    rowOf('points', 'Points', undefined, (player) => pointsAreVisible(player) ? player.victoryPointsBreakdown.total : undefined),
    // The server also sends this penalty while the points are hidden.
    ...(escapeVelocity === undefined ? [] : [rowOf(
      'escape',
      'Escape Velocity penalty',
      'assets/expansion_icons/expansion_icon_escapeVelocity.png',
      (player) => player.victoryPointsBreakdown.escapeVelocity,
      {hasLeader: false})]),
    ...countRows(SpecialTags.NEGATIVE_VP, 'Negative VP', 'assets/underworld/negative-vp.png', {hasLeader: false}),
    ...(players.value.every(({handicap}) => handicap === undefined) ? [] : [
      rowOf('handicap', 'Handicap', 'assets/resources/handicap.png', (player) => player.handicap ?? 0, {hasLeader: false})]),
    rowOf('production', 'M€ production', 'assets/resources/megacredit.png', (player) => player.megacreditProduction),
    ...countRows(SpecialTags.CITY_COUNT, 'Cities', 'assets/tiles/city.png'),
    rowOf('greeneries', 'Greenery', 'assets/tiles/greenery.png', (player) => greeneries.value.get(player.color) ?? 0),
    rowOf('hand', 'Cards In Hand', 'assets/resources/card.png', (player) => player.cardsInHandNbr),
    rowOf('played', 'Cards played', 'assets/sidebar/preferences_cards.png', (player) => player.tableau.length),
    rowOf('actions', 'Card actions left', 'assets/sidebar/preferences_actions.png', (player) => player.availableBlueCardActionCount),
    ...countRows(SpecialTags.COLONY_COUNT, 'Colonies', 'assets/tiles/colony.png'),
    ...countRows(SpecialTags.INFLUENCE, 'Influence points', 'assets/misc/influence.png'),
    ...countRows(SpecialTags.CORRUPTION, 'Corruption', 'assets/underworld/corruption.png'),
    ...countRows(SpecialTags.UNDERGROUND_TOKEN_COUNT, 'Underground tokens', 'assets/underworld/underground-token-background.png'),
  ];
});

const tagRows = computed((): ReadonlyArray<Row> => {
  const tags = [...(tagDetails.value[0]?.keys() ?? [])];
  return tags
    .filter((tag) => tag !== 'separator' && !RESULT_TAGS.has(tag))
    .flatMap((tag) => tag === SpecialTags.NONE ?
      countRows(tag, 'No tags', 'assets/tags/tag-none.png') :
      countRows(tag, tag, `assets/tags/${tag}.png`));
});

const resourceRows = computed(() => {
  const summaries = players.value.map((player) => ResourceSummary.all(player));
  return (summaries[0] ?? []).map(({type, icon, name}, index) => ({type, icon, name, cells: summaries.map((summary) => summary[index])}));
});

/** The discounts that don't depend on one tag, for every player who has any. */
const discounts = computed((): ReadonlyArray<{color: Color, text: string}> => columns.value.flatMap(({player, name}) => {
  const amount = TagDetails.discountForAll(player);
  const texts = [
    ...(amount > 0 ? [{amount, appliesTo: 'every card'}] : []),
    ...getConditionalDiscounts(player),
  ].map(({amount, appliesTo}) => `−${amount} M€ (${$t(appliesTo)})`);
  return texts.length === 0 ? [] : [{color: player.color, text: `${name}: ${texts.join(', ')}`}];
}));

function isThisPlayer(player: PublicPlayerModel): boolean {
  return player.color === props.playerView.thisPlayer?.color;
}

/** False when the server sent zeros instead of the points of `player`. */
function pointsAreVisible(player: PublicPlayerModel): boolean {
  const {showVP} = game.value.gameOptions;
  return showVP === 'all' || (showVP === 'yours' && isThisPlayer(player));
}

/** The row of something that `valueOf` counts. It returns `undefined` for a secret. `label` is in English. */
function rowOf(
  key: string,
  label: string,
  icon: string | undefined,
  valueOf: (player: PublicPlayerModel, index: number) => number | undefined,
  {hasLeader = true, details}: RowOptions = {}): Row {
  const values = players.value.map(valueOf);
  // Nobody leads if someone's number is a secret, or if nobody has anything.
  const most = hasLeader ? Math.max(...values.map((value) => value ?? Infinity)) : Infinity;
  return {
    key,
    icon,
    label: $t(label),
    cells: values.map((value, index) => ({
      text: value === undefined ? $t('hidden') : String(value).replace('-', '−'),
      kind: value === undefined ? 'hidden' : value === most && value > 0 ? 'leader' : undefined,
      detail: details?.[index],
    })),
  };
}

/** The row of something that is counted like a tag, or nothing if it isn't in the game. `label` is in English. */
function countRows(tag: InterfaceTagsType, label: string, icon: string, options?: RowOptions): ReadonlyArray<Row> {
  if (!TagDetails.isInGame(tag, game.value)) {
    return [];
  }
  const details = tagDetails.value.map((player) => player.get(tag));
  const isPoints = tag === SpecialTags.NEGATIVE_VP;
  return [rowOf(
    tag,
    label,
    icon,
    (player, index) => isPoints && !pointsAreVisible(player) ? undefined : details[index]?.count,
    {...options, details})];
}

function alliedPartyOf({partyName, agenda}: NonNullable<PublicPlayerModel['alliedParty']>): string {
  const policy = translateTextWithParams('Policy: ${0}', [getAgendaOrThrow(agenda.policyId).description]);
  return `${$t('Allied party')}: ${$t(partyName)} · ${policy}`;
}
</script>

<style scoped>
/* The sections stay in place while their contents scroll, and so do the names of the players. */
.desktop-standings {
  display: flex;
  flex-direction: column;
  gap: .35rem;
  height: 100%;
}

.desktop-standings-content {
  --list-gap: .35rem;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--list-gap);
  position: relative;
  min-height: 0;
  overflow: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--mut) transparent;
}

.desktop-standings-content > * {
  flex: none;
}

.desktop-standings-player {
  display: flex;
  align-items: center;
  gap: .3rem;
}

.desktop-standings-player svg,
.desktop-standings-table th svg {
  flex: none;
  width: var(--i-own);
  height: var(--i-own);
}

.desktop-standings-link {
  text-decoration: underline;
}

/* Fixed, so that neither five players nor long labels make the table wider than the panel. */
.desktop-standings-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}

.desktop-standings-table th {
  font-weight: 400;
}

.desktop-standings-table thead th,
.desktop-standings-table thead td {
  position: sticky;
  z-index: 1;
  top: 0;
  padding: 0 .15rem .2rem;
  background: var(--panel);
  font-size: var(--t-s);
  text-align: center;
}

/* The column of the labels. The players share the rest. */
.desktop-standings-table thead td {
  width: 36%;
}

.desktop-standings-name {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.desktop-standings-table tbody th,
.desktop-standings-table tbody td {
  height: 2.2rem;
  border-top: 1px solid var(--line);
}

.desktop-standings-table tbody th {
  overflow-wrap: anywhere;
  text-align: left;
}

/* Next to the icon, also when it needs more lines. The names of the tags are in lower case. */
.desktop-standings-label {
  display: inline-block;
  max-width: calc(100% - var(--i-tab) - .5rem);
  vertical-align: middle;
}

.desktop-standings-label::first-letter {
  text-transform: uppercase;
}

.desktop-standings-icon {
  display: inline-block;
  width: var(--i-tab);
  height: var(--i-tab);
  margin-right: .5rem;
  object-fit: contain;
  vertical-align: middle;
}

.desktop-standings-points {
  color: var(--mc);
  font-size: .8rem;
  line-height: var(--i-tab);
  text-align: center;
}

.desktop-standings-table tbody td {
  padding: .15rem;
  color: var(--mut);
  font-size: 1.15rem;
  font-variant-numeric: tabular-nums;
  text-align: center;
}

.desktop-standings-table tbody .desktop-standings-leader {
  color: var(--mc);
}

.desktop-standings-table tbody .desktop-standings-hidden {
  font-size: var(--t-s);
}

.desktop-standings-note {
  color: var(--ink);
  font-size: var(--t-s);
  white-space: nowrap;
}

.desktop-standings-note :deep(div) {
  display: inline;
}

.desktop-standings-line {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: .2rem;
}

.desktop-standings-amount {
  color: var(--ink);
}

.desktop-standings-production {
  padding: .1rem .3rem;
  border-radius: .3rem;
  background: var(--prod);
  color: var(--ink);
  font-size: var(--t-s);
}

.desktop-standings-shield {
  width: 1rem;
  height: 1rem;
}

/* The images are black. */
.desktop-standings-line .desktop-standings-shield {
  filter: invert(1);
}
</style>
