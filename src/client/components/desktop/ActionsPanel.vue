<template>
  <section class="desktop-actions" :aria-label="$t(SECTIONS[section].name)">
    <div class="desktop-actions-sections">
      <button v-for="({name}, key) in SECTIONS"
        :key="key"
        type="button"
        class="desktop-actions-section"
        :aria-pressed="key === section"
        :data-test="`section-${key}`"
        @click="openSection(key)">{{ $t(name) }}</button>
    </div>
    <p class="desktop-actions-lead">{{ $t(SECTIONS[section].lead) }}</p>
    <div v-for="row in rows" :key="row.key" class="desktop-action" :data-test="row.key">
      <div class="desktop-action-row">
        <svg v-if="row.key === 'pass'" class="desktop-action-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 4l11 8-11 8zM17 4h3v16h-3z" fill="currentColor" />
        </svg>
        <img v-else-if="row.icon !== undefined" class="desktop-action-icon" :src="row.icon" alt="">
        <div class="desktop-action-text">
          <h3>{{ row.title }}</h3>
          <div v-for="effect in row.effects" :key="effect" data-test="effect">{{ effect }}</div>
          <WarningsComponent v-if="row.warnings.length > 0" :warnings="row.warnings" data-test="warnings" />
        </div>
        <button type="button"
          class="desktop-action-button"
          :disabled="row.blocked !== undefined"
          :title="row.blocked"
          :aria-label="row.selected === undefined ? `${row.title}: ${row.label}` : row.title"
          :aria-pressed="row.selected"
          :aria-expanded="row.form === undefined ? undefined : pending === row.key"
          data-test="button"
          @click="row.choose">{{ row.label }}</button>
      </div>
      <!-- Offers its spaces on the map, and asks for confirmation, for as long as it is mounted. -->
      <SelectSpace v-if="row.key === 'plants' && pending === 'plants' && convertPlants !== undefined"
        :playerView="playerView"
        :playerinput="convertPlants.input"
        :onsave="(response) => answer(convertPlants, response)"
        :showsave="false"
        :showtitle="false" />
      <PlayerInputFactory v-if="row.form !== undefined && pending === row.key"
        :playerView="playerView"
        :playerinput="row.form.input"
        :onsave="row.form.respond"
        :showsave="true"
        :showtitle="false"
        data-test="form" />
    </div>
    <!-- The server sends the projects and their prices only with the action menu. -->
    <p v-if="section === 'projects' && blocked !== undefined" class="desktop-actions-lead" data-test="note">{{ $t('Standard projects appear here on your turn.') }}</p>
    <p v-if="rows.length === 0" class="desktop-actions-lead" data-test="empty">{{ $t(SECTIONS[section].empty) }}</p>
    <div v-if="section === 'sell' && rows.length > 0" class="desktop-actions-foot">
      <button type="button"
        class="desktop-action-button"
        :disabled="sellBlocked !== undefined || cardsToSell.length === 0"
        :title="sellBlocked"
        data-test="sell"
        @click="answer(sellPatents, {type: 'card', cards: cardsToSell})">{{ sellLabel }}</button>
    </div>
  </section>
</template>

<script setup lang="ts">
import {computed, ref, watch} from 'vue';
import {getCard} from '@/client/cards/ClientCardManifest';
import PlayerInputFactory from '@/client/components/PlayerInputFactory.vue';
import SelectSpace from '@/client/components/SelectSpace.vue';
import WarningsComponent from '@/client/components/WarningsComponent.vue';
import {ActionBlocker} from '@/client/components/desktop/ActionBlocker';
import {ActionEntry, ActionKind, ActionMenu} from '@/client/components/desktop/ActionMenu';
import {$t, translateTextWithParams} from '@/client/directives/i18n';
import {sortActiveCards} from '@/client/utils/ActiveCardsSortingOrder';
import {CardOrderStorage} from '@/client/utils/CardOrderStorage';
import {CardName} from '@/common/cards/CardName';
import {CardType} from '@/common/cards/CardType';
import {ICardRenderRoot, isICardRenderItem, ItemType} from '@/common/cards/render/Types';
import {Tag} from '@/common/cards/Tag';
import {Warning} from '@/common/cards/Warning';
import {HEAT_FOR_TEMPERATURE} from '@/common/constants';
import {InputResponse} from '@/common/inputs/InputResponse';
import {Payment} from '@/common/inputs/Payment';
import {Message} from '@/common/logs/Message';
import {CardModel} from '@/common/models/CardModel';
import {PlayerInputModel, SelectProjectCardToPlayModel} from '@/common/models/PlayerInputModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {PartyName} from '@/common/turmoil/PartyName';

type Section = 'projects' | 'cards' | 'sell' | 'other';

/**
 * The name of a standard project or a card, or what else the row is for.
 *
 * `other-` comes before the index of an action in the menu. `list` is the whole menu.
 */
type RowKey = 'plants' | 'heat' | 'pass' | 'list' | `other-${number}` | CardName;

/** An original input component, shown below a row. */
type Form = {
  input: PlayerInputModel,
  respond: (response: InputResponse) => void,
};

type Row = {
  key: RowKey,
  /** `undefined` for a row without an image. */
  icon: string | undefined,
  /** Translated. */
  title: string,
  /** What the action does, or facts about the card, translated. */
  effects: ReadonlyArray<string>,
  /** The text on the button, translated. */
  label: string,
  /** Why the button is disabled, translated. `undefined` when it is enabled. */
  blocked: string | undefined,
  /** True when the row is chosen. `undefined` when the button does not choose a row. */
  selected?: boolean,
  warnings: ReadonlyArray<Warning>,
  /** What to ask for before the action is sent. `undefined` when there is nothing to choose. */
  form?: Form,
  choose: () => void,
};

/** What each section says, in English. */
const SECTIONS: Readonly<Record<Section, {name: string, lead: string, empty?: string}>> = {
  projects: {
    name: 'Projects',
    lead: 'Each item is one action.',
  },
  cards: {
    name: 'From cards',
    lead: 'You can use each card once per generation.',
    empty: 'You have no cards with actions.',
  },
  sell: {
    name: 'Sell',
    lead: 'Each card gives 1 M€. The whole sale is one action.',
    empty: 'You have no cards to sell.',
  },
  other: {
    name: 'Other actions',
    lead: 'Actions that are not in the other sections.',
    empty: 'Other actions appear here on your turn.',
  },
};

/**
 * Actions with a control in another section or in the turn box. Every other kind is listed under "Other actions".
 *
 * Add a kind here only once it has a control elsewhere, because the original menu is hidden.
 */
const DEDICATED_KINDS: ReadonlySet<ActionKind> = new Set<ActionKind>([
  'convertHeat',
  'convertPlants',
  'standardProject',
  'pass',
  'cardAction',
  'sellPatents',
  'endTurn',
  'undo',
]);

const MOON_HABITAT = {icon: 'assets/moon/habitattile.png', effect: 'Place a habitat on the Moon, M€ production +1, TR +1'};
const MOON_MINE = {icon: 'assets/moon/minetile.png', effect: 'Place a mine on the Moon, steel production +1, TR +1'};
const MOON_ROAD = {icon: 'assets/moon/roadtile.png', effect: 'Place a road on the Moon, TR +1'};
const AIR_SCRAPPING = {icon: 'assets/global-parameters/venus.png', effect: 'Venus +2%, TR +1'};

/** How each standard project looks. One that is missing here still works, with a plain symbol. */
const PROJECTS: Readonly<Partial<Record<CardName, {icon: string, effect: string}>>> = {
  [CardName.POWER_PLANT_STANDARD_PROJECT]: {icon: 'assets/resources/power.png', effect: 'Energy production +1'},
  [CardName.ASTEROID_STANDARD_PROJECT]: {icon: 'assets/resources/asteroid.png', effect: 'Temperature +2°C, TR +1'},
  [CardName.AQUIFER_STANDARD_PROJECT]: {icon: 'assets/tiles/ocean.png', effect: 'Place an ocean, TR +1'},
  [CardName.GREENERY_STANDARD_PROJECT]: {icon: 'assets/tiles/greenery.png', effect: 'Place a greenery, oxygen +1%, TR +1'},
  [CardName.CITY_STANDARD_PROJECT]: {icon: 'assets/tiles/city.png', effect: 'Place a city, M€ production +1'},
  [CardName.BUILD_COLONY_STANDARD_PROJECT]: {icon: 'assets/tiles/colony.png', effect: 'Place a colony'},
  [CardName.BUFFER_GAS_STANDARD_PROJECT]: {icon: 'assets/resources/tr.png', effect: 'TR +1'},
  [CardName.AIR_SCRAPPING_STANDARD_PROJECT]: AIR_SCRAPPING,
  [CardName.AIR_SCRAPPING_STANDARD_PROJECT_VARIANT]: AIR_SCRAPPING,
  [CardName.MOON_HABITAT_STANDARD_PROJECT]: MOON_HABITAT,
  [CardName.MOON_HABITAT_STANDARD_PROJECT_VARIANT_1]: MOON_HABITAT,
  [CardName.MOON_HABITAT_STANDARD_PROJECT_VARIANT_2]: MOON_HABITAT,
  [CardName.MOON_MINE_STANDARD_PROJECT]: MOON_MINE,
  [CardName.MOON_MINE_STANDARD_PROJECT_VARIANT_1]: MOON_MINE,
  [CardName.MOON_MINE_STANDARD_PROJECT_VARIANT_2]: MOON_MINE,
  [CardName.MOON_ROAD_STANDARD_PROJECT]: MOON_ROAD,
  [CardName.MOON_ROAD_STANDARD_PROJECT_VARIANT_1]: MOON_ROAD,
  [CardName.MOON_ROAD_STANDARD_PROJECT_VARIANT_2]: MOON_ROAD,
  [CardName.EXCAVATE_STANDARD_PROJECT]: {icon: 'assets/underworld/excavate.png', effect: 'Excavate a space'},
  [CardName.COLLUSION_STANDARD_PROJECT]: {
    icon: 'assets/underworld/corruption.png',
    effect: 'Spend 1 corruption to convert 1 or 2 neutral delegates into your own delegates.',
  },
};

/** Plants a greenery costs before discounts. */
const PLANTS_FOR_GREENERY = 8;
/** Each takes one plant off that cost. */
const GREENERY_DISCOUNTS: ReadonlyArray<CardName> = [CardName.ECOLINE, CardName.SOIL_DETOXIFICATION];
/** Heat a temperature step costs under the third policy of the Kelvinists. */
const HEAT_WITH_KELVINISTS = 6;

/** Provisional: Q6. The server doesn't say why it does not offer an action. */
const NOT_AVAILABLE = 'Not available now';

const props = defineProps<{
  playerView: PlayerViewModel;
}>();

const emit = defineEmits<{
  /** The answer to the action menu. */
  respond: [response: InputResponse];
}>();

const section = ref<Section>('projects');

/** The row that waits for a second step: a space, a form or a confirmation. */
const pending = ref<RowKey>();

/** In the order the player chose them, as in the original form. */
const cardsToSell = ref<Array<CardName>>([]);

const menu = computed(() => ActionMenu.from(props.playerView.waitingFor));
const convertPlants = computed(() => menu.value?.get('convertPlants'));
const convertHeat = computed(() => menu.value?.get('convertHeat'));
const standardProject = computed(() => menu.value?.get('standardProject'));
const cardAction = computed(() => menu.value?.get('cardAction'));
const sellPatents = computed(() => menu.value?.get('sellPatents'));
const pass = computed(() => menu.value?.get('pass'));

const blocked = computed(() => ActionBlocker.reason(props.playerView));

/** Plants a greenery costs. The server only says so while it offers the action. */
const plantsNeeded = computed((): number => {
  const {tableau} = props.playerView.thisPlayer;
  return numberIn(convertPlants.value?.input.title) ??
    PLANTS_FOR_GREENERY - tableau.filter((card) => GREENERY_DISCOUNTS.includes(card.name)).length;
});

/** Heat a temperature step costs. The server only says so while it offers the action. */
const heatNeeded = computed((): number => {
  const {turmoil} = props.playerView.game;
  const isDiscounted = turmoil?.ruling === PartyName.KELVINISTS && turmoil.politicalAgendas?.kelvinists.policyId === 'kp03';
  return numberIn(convertHeat.value?.input.title) ?? (isDiscounted ? HEAT_WITH_KELVINISTS : HEAT_FOR_TEMPERATURE);
});

/** The first number in `title`, or in its first value. */
function numberIn(title: string | Message | undefined): number | undefined {
  const text = typeof title === 'object' ? String(title.data[0]?.value) : title;
  const digits = text?.match(/\d+/)?.[0];
  return digits === undefined ? undefined : parseInt(digits);
}

const rows = computed((): ReadonlyArray<Row> => {
  const sections = {projects: projectRows, cards: cardRows, sell: sellRows, other: otherRows};
  return sections[section.value].value;
});

const projectRows = computed((): ReadonlyArray<Row> => {
  const {plants, heat} = props.playerView.thisPlayer;
  const isPlacing = pending.value === 'plants';
  return [
    {
      key: 'heat',
      icon: 'assets/resources/heat.png',
      title: $t('Heat the planet'),
      effects: [$t('Temperature +2°C, TR +1')],
      label: translateTextWithParams('${0} heat', [String(heatNeeded.value)]),
      blocked: reason(convertHeat.value, heat < heatNeeded.value ?
        translateTextWithParams('You have ${0} of ${1} heat', [String(heat), String(heatNeeded.value)]) :
        undefined),
      warnings: convertHeat.value?.warnings ?? [],
      choose: () => answer(convertHeat.value, {type: 'option'}),
    },
    {
      key: 'plants',
      icon: 'assets/tiles/greenery.png',
      title: $t('Plant a greenery'),
      effects: [$t(isPlacing ? 'Choose a space on the map' : 'Oxygen +1%, TR +1')],
      // Provisional: Q4. Nothing was sent yet, so this is the one placement that can be cancelled.
      label: isPlacing ? $t('Cancel') : translateTextWithParams('${0} plants', [String(plantsNeeded.value)]),
      blocked: isPlacing ? undefined : reason(convertPlants.value, plants < plantsNeeded.value ?
        translateTextWithParams('You have ${0} of ${1} plants', [String(plants), String(plantsNeeded.value)]) :
        undefined),
      warnings: convertPlants.value?.warnings ?? [],
      choose: () => toggle('plants'),
    },
    ...(standardProject.value?.input.cards ?? []).map(projectRow),
    {
      key: 'pass',
      icon: undefined,
      title: $t('Pass for this generation'),
      effects: [],
      label: $t(pending.value === 'pass' ? 'Are you sure?' : 'Pass'),
      // The menu always has this option, except during Head Start.
      blocked: reason(pass.value, $t('Not available during Head Start')),
      warnings: pass.value?.warnings ?? [],
      choose: () => pending.value === 'pass' ? answer(pass.value, {type: 'option'}) : toggle('pass'),
    },
  ];
});

function projectRow(card: CardModel): Row {
  const cost = card.calculatedCost ?? 0;
  const input = standardProject.value?.input;
  const project = PROJECTS[card.name];
  const form = input !== undefined && !card.isDisabled && needsForm(card, input) ? {
    input: {...input, cards: [card]},
    respond: (response: InputResponse) => answer(standardProject.value, response),
  } : undefined;
  return {
    key: card.name,
    icon: project?.icon ?? 'assets/resources/megacredit.png',
    title: titleOf(card),
    effects: project === undefined ? [] : [$t(project.effect)],
    label: priceOf(card),
    blocked: reason(card.isDisabled ? undefined : standardProject.value, undefined),
    warnings: card.warnings ?? [],
    form,
    choose: () => form !== undefined ?
      toggle(card.name) :
      answer(standardProject.value, {type: 'projectCard', card: card.name, payment: Payment.of({megacredits: cost})}),
  };
}

/** The played cards with an action. Those that can be used now come first. */
const cardRows = computed((): ReadonlyArray<Row> => {
  const usable = (cardAction.value?.input.cards ?? []).filter((card) => !card.isDisabled);
  const usableNames = new Set(usable.map((card) => card.name));
  const others = props.playerView.thisPlayer.tableau.filter((card) => {
    const clientCard = getCard(card.name);
    // The menu has a separate option for CEOs.
    return clientCard?.hasAction === true && clientCard.type !== CardType.CEO && !usableNames.has(card.name);
  });
  return [
    ...sortActiveCards(usable).map((card) => cardRow(card, cardAction.value)),
    ...sortActiveCards(others).map((card) => cardRow(card, undefined)),
  ];
});

/** `entry` is `undefined` when `card` can't be used now. */
function cardRow(card: CardModel, entry: ActionEntry | undefined): Row {
  const clientCard = getCard(card.name);
  const isUsed = entry === undefined && props.playerView.thisPlayer.actionsThisGeneration.includes(card.name);
  const effects = actionTexts(clientCard?.metadata.renderData).map((text) => $t(text));
  if (clientCard?.resourceType !== undefined) {
    effects.push(translateTextWithParams('On this card: ${0}', [String(card.resources ?? 0)]));
  }
  return {
    key: card.name,
    icon: tagIcon(card),
    title: titleOf(card),
    effects,
    label: $t(isUsed ? 'Used' : 'Use'),
    blocked: isUsed ? $t('Already used in this generation') : reason(entry, undefined),
    warnings: entry === undefined ? [] : card.warnings ?? [],
    choose: () => answer(entry, {type: 'card', cards: [card.name]}),
  };
}

/** The descriptions of the actions drawn on a card, in English. */
function actionTexts(item: ItemType): Array<string> {
  // Most cards have a description below the symbols. Others have the text between them, some in parentheses.
  const text = item !== undefined && isICardRenderItem(item) ? item.text : item;
  if (typeof text === 'string') {
    return /^\(?Action: ./i.test(text) ? [text] : [];
  }
  const {rows = []} = (item ?? {}) as Partial<ICardRenderRoot>;
  return rows.flat().flatMap(actionTexts);
}

/** Why cards can't be sold now, translated. */
const sellBlocked = computed(() => reason(sellPatents.value, undefined));

const sellLabel = computed((): string => {
  const count = String(cardsToSell.value.length);
  return cardsToSell.value.length === 0 ? $t('Choose cards') : translateTextWithParams('Sell ${0} for ${1} M€', [count, count]);
});

const sellRows = computed((): ReadonlyArray<Row> => {
  const {id, cardsInHand} = props.playerView;
  const cards = sellPatents.value?.input.cards ?? cardsInHand;
  return CardOrderStorage.getOrdered(CardOrderStorage.getCardOrder(id), cards).map((card) => {
    const selected = cardsToSell.value.includes(card.name);
    return {
      key: card.name,
      icon: tagIcon(card),
      title: titleOf(card),
      effects: [translateTextWithParams('Cost ${0} M€', [String(card.calculatedCost ?? 0)])],
      label: $t(selected ? 'Selected' : 'Select'),
      blocked: sellBlocked.value,
      selected,
      // The warnings of a card in hand are about playing it.
      warnings: [],
      choose: () => {
        cardsToSell.value = selected ?
          cardsToSell.value.filter((name) => name !== card.name) :
          [...cardsToSell.value, card.name];
      },
    };
  });
});

/** The actions without a control elsewhere, and the original menu in case one is still missing. */
const otherRows = computed((): ReadonlyArray<Row> => {
  const {waitingFor} = props.playerView;
  if (menu.value === undefined || waitingFor === undefined) {
    return [];
  }
  return [
    ...menu.value.entries.filter((entry) => !DEDICATED_KINDS.has(entry.kind)).map(otherRow),
    {
      ...formRow('list', $t('All actions (list)'), {input: waitingFor, respond: (response) => emit('respond', response)}),
      effects: [$t('The original menu, in case something is missing here.')],
    },
  ];
});

function otherRow(entry: ActionEntry): Row {
  const {input, index} = entry;
  const key: RowKey = `other-${index}`;
  const title = $t(input.title);
  if (input.type !== 'option') {
    return formRow(key, title, {input, respond: (response) => answer(entry, response)});
  }
  return {
    key,
    icon: undefined,
    title,
    effects: [],
    label: $t(input.buttonLabel),
    blocked: undefined,
    warnings: entry.warnings,
    choose: () => answer(entry, {type: 'option'}),
  };
}

/** Creates a row that only opens and closes `form`. `title` is translated. */
function formRow(key: RowKey, title: string, form: Form): Row {
  return {
    key,
    icon: undefined,
    title,
    effects: [],
    label: $t(pending.value === key ? 'Close' : 'Select'),
    blocked: undefined,
    // The form shows its own.
    warnings: [],
    form,
    choose: () => toggle(key),
  };
}

/** The translated name of a card. Some names have a suffix that sets them apart from another card. */
function titleOf(card: CardModel): string {
  return $t(card.name.split(':')[0]);
}

/** The image of the first tag of a card. */
function tagIcon(card: CardModel): string {
  const clientCard = getCard(card.name);
  const tag = clientCard?.tags[0] ?? (clientCard?.type === CardType.EVENT ? Tag.EVENT : 'empty');
  return `assets/tags/${tag === Tag.CLONE ? card.cloneTag ?? tag : tag}.png`;
}

/** The price of a project, with the resources that M€ can't replace. */
function priceOf(card: CardModel): string {
  const parts = [`${card.calculatedCost ?? 0} M€`];
  for (const [unit, name] of [['steel', 'Steel'], ['titanium', 'Titanium']] as const) {
    const amount = card.reserveUnits?.[unit] ?? 0;
    if (amount > 0) {
      parts.push(`${amount} ${$t(name)}`);
    }
  }
  return parts.join(' + ');
}

/** True when `card` can be paid for in more than one way, or has costs that only the payment form explains. */
function needsForm(card: CardModel, input: SelectProjectCardToPlayModel): boolean {
  if (input.paymentOptions.heat === true || card.additionalProjectCosts !== undefined) {
    return true;
  }
  const {steel, titanium} = props.playerView.thisPlayer;
  const {steel: reservedSteel, titanium: reservedTitanium} = card.reserveUnits ?? {steel: 0, titanium: 0};
  const canPayWith = card.standardProjectCanPayWith ?? {};
  const canUseTitanium = canPayWith.titanium === true || input.paymentOptions.lunaTradeFederationTitanium === true;
  return (canPayWith.steel === true && steel > reservedSteel) ||
    (canUseTitanium && titanium > reservedTitanium) ||
    (canPayWith.seeds === true && input.seeds > 0) ||
    (canPayWith.kuiperAsteroids === true && input.kuiperAsteroids > 0) ||
    // Every standard project accepts these.
    input.auroraiData > 0 ||
    input.spireScience > 0;
}

/** Why an action can't be taken, translated. `detail` explains why the menu doesn't have `entry`, if that is known. */
function reason(entry: ActionEntry | undefined, detail: string | undefined): string | undefined {
  if (blocked.value !== undefined) {
    return $t(blocked.value);
  }
  if (entry === undefined) {
    return detail ?? $t(NOT_AVAILABLE);
  }
  return pending.value === 'plants' ? $t('Choose a space on the map first') : undefined;
}

/** Shows another section. This cancels a second step, because its controls disappear. */
function openSection(newSection: Section) {
  section.value = newSection;
  pending.value = undefined;
}

function toggle(key: RowKey) {
  pending.value = pending.value === key ? undefined : key;
}

function answer(entry: ActionEntry | undefined, response: InputResponse) {
  if (entry === undefined) {
    return;
  }
  // The server may reject the answer. The space, the payment and the cards stay, so the player can change them.
  if (entry.kind === 'pass') {
    pending.value = undefined;
  }
  emit('respond', entry.respond(response));
}

// The server gives every prompt its own `requestId`, so nothing chosen here carries over to another menu.
watch(() => props.playerView.requestId, () => {
  pending.value = undefined;
  cardsToSell.value = [];
});
</script>

<style scoped>
.desktop-actions {
  display: flex;
  flex-direction: column;
  gap: .35rem;
}

/* The list scrolls between these two. */
.desktop-actions-sections,
.desktop-actions-foot {
  position: sticky;
  z-index: 1;
  display: flex;
  gap: .25rem;
  background: var(--panel);
}

.desktop-actions-sections {
  flex-wrap: wrap;
  top: 0;
}

.desktop-actions-foot {
  bottom: 0;
}

.desktop-actions-foot .desktop-action-button {
  flex: 1;
}

.desktop-actions-section {
  min-height: var(--tap);
  padding: 0 .65rem;
  border: 0;
  border-radius: var(--r-s);
  background: none;
  color: var(--mut);
  font: inherit;
  white-space: nowrap;
  cursor: pointer;
}

.desktop-actions-section[aria-pressed="true"] {
  background: var(--cell);
  box-shadow: inset 0 -3px 0 var(--acc);
  color: var(--ink);
}

.desktop-actions-lead {
  margin: 0;
  color: var(--mut);
  font-size: var(--t-s);
}

.desktop-action {
  flex: none;
  border-radius: var(--r);
  background: var(--cell);
}

.desktop-action-row {
  display: flex;
  align-items: center;
  gap: .65rem;
  min-height: 3.45rem;
  padding: .2rem .5rem .2rem .6rem;
}

.desktop-action-icon {
  flex: none;
  width: var(--i-row);
  height: var(--i-row);
  object-fit: contain;
}

.desktop-action-text {
  flex: 1;
  min-width: 0;
  color: var(--mut);
  font-size: var(--t-s);
}

.desktop-action-text h3 {
  margin: 0;
  color: var(--ink);
  font-size: 1.05rem;
  font-weight: 400;
  line-height: inherit;
}

.desktop-action-text :deep(.card-warning) {
  padding: 0;
  color: inherit;
  font-size: inherit;
}

.desktop-action-button {
  flex: none;
  min-width: 5.2rem;
  min-height: var(--tap);
  padding: 0 .8rem;
  border: 0;
  border-radius: var(--r-s);
  background: var(--acc);
  color: var(--on);
  font: inherit;
  white-space: nowrap;
  cursor: pointer;
}

.desktop-action-button:hover:enabled {
  filter: brightness(1.1);
}

.desktop-action-button:disabled {
  background: none;
  box-shadow: inset 0 0 0 1px var(--line);
  color: var(--mut);
  cursor: default;
}

.desktop-action-button[aria-pressed="true"]:enabled {
  background: none;
  box-shadow: inset 0 0 0 2px var(--acc);
  color: var(--acc);
}

/* The panel scrolls, which would cut off an outline around the edge. */
.desktop-actions-section:focus-visible,
.desktop-action-button:focus-visible {
  outline-offset: -3px;
}
</style>
