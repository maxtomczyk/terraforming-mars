<template>
  <div class="select-initial-cards" :class="{'select-initial-cards--desktop': isDesktop}">
    <ConfirmDialog
      message="Continue without buying any project cards?"
      ref="confirmation"
      @accept="confirmSelection" />
    <div v-if="isPhone" class="phone-tabs" role="group" :aria-label="$t('Cards')">
      <button v-for="{name, title, count} in tabs"
        :key="name"
        type="button"
        class="phone-tab"
        :aria-pressed="tab === name"
        :data-test="'tab-' + name"
        @click="openTab(name)">{{ $t(title) }} {{ count }}</button>
    </div>
    <div class="select-initial-cards-groups" :class="{'select-initial-cards-groups--ceo': hasCeo}">
      <section v-show="isShown('corporations')" class="select-initial-cards-group select-initial-cards-group--corporations" data-test="corporations">
        <div v-if="isDesktop" class="select-initial-cards-head">
          <h2>{{ $t('Select a corporation') }}</h2>
        </div>
        <SelectCard :playerView="playerView" :playerinput="corpCardOption" :showtitle="!isDesktop" :onsave="noop" @cardschanged="corporationChanged">
          <template v-if="isDesktop" #card="{card}"><SetupCard :card="card" /></template>
        </SelectCard>
        <div v-if="playerCanChooseAridor" class="player-home-colony-cont">
          <div v-i18n>These are the colony tiles Aridor may choose from:</div>
          <div class="discarded-colonies-for-aridor">
            <div class="player-home-colony small-colony" v-for="colonyName in playerView.game.discardedColonies" :key="colonyName">
              <Colony :colony="getColony(colonyName)" :active="getColony(colonyName).isActive" />
            </div>
          </div>
        </div>
      </section>
      <section v-if="hasPrelude" v-show="isShown('preludes')" class="select-initial-cards-group select-initial-cards-group--preludes" data-test="preludes">
        <div v-if="isDesktop" class="select-initial-cards-head">
          <h2>{{ $t('Preludes') }}</h2>
          <span data-test="count">{{ countOf(selectedPreludes, preludeCardOption) }}</span>
        </div>
        <SelectCard :playerView="playerView" :playerinput="preludeCardOption" :showtitle="!isDesktop" :onsave="noop" @cardschanged="preludesChanged">
          <template v-if="isDesktop" #card="{card}"><SetupCard :card="card" /></template>
        </SelectCard>
      </section>
      <section v-if="hasCeo" v-show="isShown('ceos')" class="select-initial-cards-group select-initial-cards-group--ceos" data-test="ceos">
        <div v-if="isDesktop" class="select-initial-cards-head">
          <h2>{{ $t('CEO') }}</h2>
          <span data-test="count">{{ countOf(selectedCeos, ceoCardOption) }}</span>
        </div>
        <SelectCard :playerView="playerView" :playerinput="ceoCardOption" :showtitle="!isDesktop" :onsave="noop" @cardschanged="ceosChanged">
          <template v-if="isDesktop" #card="{card}"><SetupCard :card="card" /></template>
        </SelectCard>
      </section>
      <section v-show="isShown('projects')" class="select-initial-cards-group select-initial-cards-group--projects" data-test="projects">
        <div v-if="isDesktop" class="select-initial-cards-head">
          <h2>{{ translateTextWithParams('Buy cards for ${0} M€ each', [String(cardCost)]) }}</h2>
          <span data-test="count">{{ translateTextWithParams('Selected: ${0}, ${1} M€ in total', [String(selectedCards.length), String(selectedCards.length * cardCost)]) }}</span>
        </div>
        <SelectCard :playerView="playerView" :playerinput="projectCardOption" :showtitle="!isDesktop" :onsave="noop" @cardschanged="cardsChanged">
          <template v-if="isDesktop" #card="{card}"><SetupCard :card="card" /></template>
        </SelectCard>
      </section>
    </div>
    <div :class="{'select-initial-cards-foot': isDesktop}">
      <template v-if="selectedCorporations.length === 1">
        <div v-if="isDesktop" class="select-initial-cards-money">
          <div>{{ $t('You will start with') }}</div>
          <strong data-test="money">{{ getStartingMegacredits() + getAfterPreludes() }} M€</strong>
          <span data-test="sum">{{ sum }}</span>
        </div>
        <template v-else>
          <div><span v-i18n>Starting M€:</span> <div class="starting-megacredits">{{ getStartingMegacredits() }}</div></div>
          <div v-if="hasPrelude"><span v-i18n>After Preludes:</span> <div class="starting-megacredits">{{ getStartingMegacredits() + getAfterPreludes() }}</div></div>
        </template>
      </template>
      <div v-if="warning !== undefined" class="tm-warning">
        <label class="label label-error">{{ $t(warning) }}</label>
      </div>
      <!-- :key=warning is a way of validating that the state of the button should change. If the warning changes, or disappears, that's a signal that the button might change. -->
      <!-- On a phone, the warning takes its place. -->
      <AppButton :disabled="!valid" v-if="showsave && (valid || !isPhone)" @click="saveIfConfirmed" type="submit" :title="playerinput.buttonLabel" />
    </div>
  </div>
</template>

<script lang="ts">

import {defineComponent} from 'vue';

import AppButton from '@/client/components/common/AppButton.vue';
import {getCard, getCardOrThrow} from '@/client/cards/ClientCardManifest';
import {CardName} from '@/common/cards/CardName';
import * as constants from '@/common/constants';
import {PlayerInputModel, SelectCardModel, SelectInitialCardsModel} from '@/common/models/PlayerInputModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import SelectCard from '@/client/components/SelectCard.vue';
import {useScreenLayout} from '@/client/components/desktop/ScreenLayout';
import SetupCard from '@/client/components/desktop/SetupCard.vue';
import {translateTextWithParams} from '@/client/directives/i18n';
import ConfirmDialog from '@/client/components/common/ConfirmDialog.vue';
import {getPreferences, Preferences, PreferencesManager} from '@/client/utils/PreferencesManager';
import {Tag} from '@/common/cards/Tag';
import {SelectInitialCardsResponse} from '@/common/inputs/InputResponse';
import {CardType} from '@/common/cards/CardType';
import Colony from '@/client/components/colonies/Colony.vue';
import {ColonyName} from '@/common/colonies/ColonyName';
import {ColonyModel, simpleColonyModel} from '@/common/models/ColonyModel';
import * as titles from '@/common/inputs/SelectInitialCards';
import {sum} from '@/common/utils/utils';

/** A group of cards to choose from. On a phone, only one is on screen. */
type CardGroup = 'corporations' | 'preludes' | 'ceos' | 'projects';

type DataModel = {
  /** The group that is open on a phone. */
  tab: CardGroup,
  selectedCards: Array<CardName>,
  // End result will be a single CEO, but the player may select multiple while deciding what to keep.
  selectedCeos: Array<CardName>,
  // End result will be a single corporation, but the player may select multiple while deciding what to keep.
  selectedCorporations: Array<CardName>,
  selectedPreludes: Array<CardName>,
  valid: boolean,
  warning: string | undefined,
}

type Refs = {
  confirmation: InstanceType<typeof ConfirmDialog>;
};

export default defineComponent({
  name: 'SelectInitialCards',
  setup() {
    const {isPhone} = useScreenLayout('none');
    return {isNarrow: isPhone};
  },
  props: {
    playerView: {
      type: Object as () => PlayerViewModel,
      required: true,
    },
    playerinput: {
      type: Object as () => SelectInitialCardsModel,
      required: true,
    },
    onsave: {
      type: Function as unknown as () => (out: SelectInitialCardsResponse) => void,
      required: true,
    },
    showsave: {
      type: Boolean,
      required: true,
    },
    showtitle: {
      type: Boolean,
      default: true,
    },
    preferences: {
      type: Object as () => Readonly<Preferences>,
      default: () => PreferencesManager.INSTANCE.values(),
    },
  },
  components: {
    AppButton,
    SelectCard,
    SetupCard,
    ConfirmDialog,
    Colony,
  },
  data(): DataModel {
    return {
      tab: 'corporations',
      selectedCards: [],
      selectedCeos: [],
      selectedCorporations: [],
      selectedPreludes: [],
      valid: false,
      warning: undefined,
    };
  },
  methods: {
    isShown(group: CardGroup): boolean {
      return !this.isPhone || this.tab === group;
    },
    openTab(group: CardGroup) {
      this.tab = group;
      document.documentElement.scrollTop = 0;
    },
    noop() {
      throw new Error('should not be called');
    },
    getAfterPreludes() {
      return sum(this.selectedPreludes.map((prelude) => {
        const card = getCardOrThrow(prelude);
        const base = card.startingMegaCredits ?? 0;
        // Head Start: gain 2 M€ for each project card in hand.
        const headStart = prelude === CardName.HEAD_START ? this.selectedCards.length * 2 : 0;
        return base + headStart + this.extra(prelude);
      }));
    },
    extra(prelude: CardName): number {
      const card = getCardOrThrow(prelude);
      switch (this.selectedCorporations.length === 1 ? this.selectedCorporations[0] : undefined) {
      // For each step you increase the production of a resource ... you also gain that resource.
      case CardName.MANUTECH:
        return card.productionBox?.megacredits ?? 0;

      // When you place a city tile, gain 3 M€.
      case CardName.THARSIS_REPUBLIC:
        switch (prelude) {
        case CardName.SELF_SUFFICIENT_SETTLEMENT:
        case CardName.EARLY_SETTLEMENT:
        case CardName.STRATEGIC_BASE_PLANNING:
          return 3;
        }
        return 0;

      // When ANY microbe tag is played ... lose 4 M€ or as much as possible.
      case CardName.PHARMACY_UNION:
        const tags = card.tags.filter((tag) => tag === Tag.MICROBE).length;
        return (-4 * tags);

      // When a microbe tag is played, incl. this, THAT PLAYER gains 2 M€,
      case CardName.SPLICE:
        const microbeTags = card.tags.filter((tag) => tag === Tag.MICROBE).length;
        return (2 * microbeTags);

      // Whenever Venus is terraformed 1 step, you gain 2 M€
      case CardName.APHRODITE:
        switch (prelude) {
        case CardName.VENUS_FIRST:
          return 4;
        case CardName.HYDROGEN_BOMBARDMENT:
          return 2;
        }
        return 0;

      // When any player raises any Moon Rate, gain 1M€ per step.
      case CardName.LUNA_FIRST_INCORPORATED:
        switch (prelude) {
        case CardName.FIRST_LUNAR_SETTLEMENT:
        case CardName.CORE_MINE:
        case CardName.BASIC_INFRASTRUCTURE:
          return 1;
        case CardName.MINING_COMPLEX:
          return 2;
        }
        return 0;

      // When you place an ocean tile, gain 4MC
      case CardName.POLARIS:
        switch (prelude) {
        case CardName.AQUIFER_TURBINES:
        case CardName.POLAR_INDUSTRIES:
          return 4;
        case CardName.GREAT_AQUIFER:
          return 8;
        }
        return 0;

      // Gain 4MC for playing a card with no tags.
      // Gain 1MC for playing a card with 1 tag.
      case CardName.SAGITTA_FRONTIER_SERVICES:
        const count = card.tags.filter((tag) => tag !== Tag.WILD).length;
        return count === 0 ? 4 : count === 1 ? 1 : 0;

      default:
        return 0;
      }
    },
    getStartingMegacredits() {
      if (this.selectedCorporations.length !== 1) {
        return NaN;
      }
      const corpName = this.selectedCorporations[0];
      const corporation = getCardOrThrow(corpName);
      // The ?? 0 is only because ClientCard applies to _all_ cards.

      let starting = corporation.startingMegaCredits ?? 0;
      starting -= this.selectedCards.length * this.cardCost;

      if (corpName === CardName.SAGITTA_FRONTIER_SERVICES) {
        // Effect for playing itself.
        starting += 4;
      }

      return starting;
    },
    saveIfConfirmed() {
      const projectCards = this.selectedCards.filter((name) => getCard(name)?.type !== CardType.PRELUDE);
      let showAlert = false;
      if (this.preferences.show_alerts && projectCards.length === 0) {
        showAlert = true;
      }
      if (showAlert) {
        this.typedRefs.confirmation.show();
      } else {
        this.saveData();
      }
    },
    saveData() {
      const result: SelectInitialCardsResponse = {
        type: 'initialCards',
        responses: [],
      };

      if (this.selectedCorporations.length === 1) {
        result.responses.push({
          type: 'card',
          cards: [this.selectedCorporations[0]],
        });
      }
      if (this.hasPrelude) {
        result.responses.push({
          type: 'card',
          cards: this.selectedPreludes,
        });
      }
      if (this.hasCeo) {
        result.responses.push({
          type: 'card',
          cards: this.selectedCeos,
        });
      }
      result.responses.push({
        type: 'card',
        cards: this.selectedCards,
      });
      this.onsave(result);
    },

    cardsChanged(cards: Array<CardName>) {
      this.selectedCards = cards;
      this.validate();
    },
    ceosChanged(cards: Array<CardName>) {
      this.selectedCeos = cards;
      this.validate();
    },
    corporationChanged(cards: Array<CardName>) {
      this.selectedCorporations = cards;
      this.validate();
    },
    preludesChanged(cards: Array<CardName>) {
      this.selectedPreludes = cards;
      this.validate();
    },

    calcuateWarning(): boolean {
      // Start with warning being empty.
      this.warning = undefined;
      if (this.selectedCorporations.length === 0) {
        this.warning = 'Select a corporation';
        return false;
      }
      if (this.selectedCorporations.length > 1) {
        this.warning = 'You selected too many corporations';
        return false;
      }
      if (this.hasPrelude) {
        if (this.selectedPreludes.length < 2) {
          this.warning = 'Select 2 preludes';
          return false;
        }
        if (this.selectedPreludes.length > 2) {
          this.warning = 'You selected too many preludes';
          return false;
        }
      }
      if (this.hasCeo) {
        if (this.selectedCeos.length < 1) {
          this.warning = 'Select 1 CEO';
          return false;
        }
        if (this.selectedCeos.length > 1) {
          this.warning = 'You selected too many CEOs';
          return false;
        }
      }
      if (this.selectedCards.length === 0) {
        this.warning = 'You haven\'t selected any project cards';
        return true;
      }
      return true;
    },
    validate() {
      this.valid = this.calcuateWarning();
    },
    confirmSelection() {
      this.saveData();
    },
    /** How many cards of `option` are selected, and how many the player has to select. */
    countOf(selected: ReadonlyArray<CardName>, option: SelectCardModel): string {
      return translateTextWithParams('${0} of ${1}', [String(selected.length), String(option.min)]);
    },
    getColony(colonyName: ColonyName): ColonyModel {
      return simpleColonyModel(colonyName);
    },
  },
  computed: {
    translateTextWithParams(): typeof translateTextWithParams {
      return translateTextWithParams;
    },
    /** True on the desktop screen. The old view shows the full cards below each other. */
    isDesktop(): boolean {
      return this.preferences.desktop_ui;
    },
    /** True on the desktop screen when it has its phone layout. */
    isPhone(): boolean {
      return this.isDesktop && this.isNarrow;
    },
    /** `title` is in English. `count` tells how many cards are selected, and how many the player has to select. */
    tabs(): ReadonlyArray<{name: CardGroup, title: string, count: string}> {
      return [
        {name: 'corporations', title: 'Corporation', count: ''},
        ...(this.hasPrelude ? [{name: 'preludes', title: 'Preludes', count: `${this.selectedPreludes.length}/${this.preludeCardOption.min}`} as const] : []),
        ...(this.hasCeo ? [{name: 'ceos', title: 'CEO', count: `${this.selectedCeos.length}/${this.ceoCardOption.min}`} as const] : []),
        {name: 'projects', title: 'Cards', count: String(this.selectedCards.length)},
      ];
    },
    /** What each project card costs with the selected corporation. */
    cardCost(): number {
      const [corporation] = this.selectedCorporations;
      const cardCost = this.selectedCorporations.length === 1 ? getCardOrThrow(corporation).cardCost : undefined;
      return cardCost ?? constants.CARD_COST;
    },
    /** How the M€ at the start add up, such as "42 − 12 + 20". */
    sum(): string {
      const spent = this.selectedCards.length * this.cardCost;
      const preludes = this.getAfterPreludes();
      const parts = [String(this.getStartingMegacredits() + spent), `− ${spent}`];
      if (preludes !== 0) {
        parts.push(`${preludes > 0 ? '+' : '−'} ${Math.abs(preludes)}`);
      }
      return parts.join(' ');
    },
    typedRefs(): Refs {
      return this.$refs as Refs;
    },
    playerCanChooseAridor() {
      return this.playerView.dealtCorporationCards.some((card) => card.name === CardName.ARIDOR);
    },
    hasPrelude() {
      return hasOption(this.playerinput.options, titles.SELECT_PRELUDE_TITLE);
    },
    hasCeo() {
      return hasOption(this.playerinput.options, titles.SELECT_CEO_TITLE);
    },
    corpCardOption() {
      const option = getOption(this.playerinput.options, titles.SELECT_CORPORATION_TITLE);
      if (getPreferences().experimental_ui) {
        option.min = 1;
        option.max = option.cards.length;
      }
      return option;
    },
    preludeCardOption() {
      const option = getOption(this.playerinput.options, titles.SELECT_PRELUDE_TITLE);
      if (getPreferences().experimental_ui) {
        option.max = option.cards.length;
      }
      return option;
    },
    ceoCardOption() {
      const option = getOption(this.playerinput.options, titles.SELECT_CEO_TITLE);
      if (getPreferences().experimental_ui) {
        option.max = option.cards.length;
      }
      return option;
    },
    projectCardOption() {
      return getOption(this.playerinput.options, titles.SELECT_PROJECTS_TITLE);
    },
  },
  mounted() {
    this.validate();
  },
});

function getOption(options: Array<PlayerInputModel>, title: string): SelectCardModel {
  const option = options.find((option) => option.title === title);
  if (option === undefined) {
    throw new Error('invalid input, missing option');
  }
  if (option.type !== 'card') {
    throw new Error('invalid input, Not a SelectCard option');
  }
  return option;
}

function hasOption(options: Array<PlayerInputModel>, title: string): boolean {
  const option = options.find((option) => option.title === title);
  return option !== undefined;
}
</script>

<style scoped>
.select-initial-cards--desktop {
  display: flex;
  flex-direction: column;
  gap: .9rem;
}

.select-initial-cards--desktop .select-initial-cards-groups {
  display: grid;
  grid-template-columns: 17.5rem 14rem minmax(0, 1fr);
  gap: 1rem;
}

.select-initial-cards--desktop .select-initial-cards-groups--ceo {
  grid-template-columns: 16rem 13rem 13rem minmax(0, 1fr);
}

.select-initial-cards--desktop .select-initial-cards-group {
  min-width: 0;
  padding: 1rem;
  border-radius: .9rem;
  background: var(--panel);
}

/* Takes the columns of the groups that the game doesn't have. */
.select-initial-cards--desktop .select-initial-cards-group--projects {
  grid-column-end: -1;
}

.select-initial-cards--desktop .select-initial-cards-group--corporations + .select-initial-cards-group--projects {
  grid-column-start: 2;
}

.select-initial-cards-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: .6rem;
  margin-bottom: .8rem;
  color: var(--mut);
}

.select-initial-cards-head h2 {
  color: var(--ink);
  font-size: var(--t-l);
}

/* The colours are those of the cards of the design. `SelectCard` puts each card in a label, after its hidden input. */
.select-initial-cards--desktop :deep(.wf-component--select-card) {
  display: grid;
  gap: .7rem;
}

.select-initial-cards--desktop .select-initial-cards-group--projects :deep(.wf-component--select-card) {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.select-initial-cards--desktop .select-initial-cards-groups--ceo .select-initial-cards-group--projects :deep(.wf-component--select-card) {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.select-initial-cards--desktop :deep(.wf-component--select-card > :not(label)) {
  grid-column: 1 / -1;
}

.select-initial-cards--desktop :deep(.cardbox) {
  display: block;
  margin: 0;
  cursor: pointer;
}

.select-initial-cards--desktop :deep(.cardbox:hover .setup-card) {
  box-shadow: 0 0 0 2px var(--mut);
}

.select-initial-cards--desktop :deep(input:checked + .setup-card) {
  box-shadow: 0 0 0 3px var(--acc);
}

.select-initial-cards--desktop :deep(input:disabled + .setup-card) {
  box-shadow: none;
  cursor: default;
}

/* Stays in sight while the cards scroll. */
.select-initial-cards-foot {
  display: flex;
  align-items: center;
  gap: 1.2rem;
  position: sticky;
  z-index: 2;
  bottom: .6rem;
  min-height: 4.6rem;
  padding: .6rem 1.2rem;
  box-sizing: border-box;
  border-radius: .9rem;
  background: var(--panel);
  box-shadow: 0 0 1.5rem #1c0c1499;
}

.select-initial-cards-money {
  color: var(--mut);
}

.select-initial-cards-money strong {
  margin-right: .7rem;
  color: var(--mc);
  font-size: var(--t-xl);
  font-weight: 400;
}

.select-initial-cards-foot .tm-warning {
  margin-left: auto;
}

.select-initial-cards-foot .label {
  padding: 0;
  background: none;
  color: var(--he);
  font-size: 1.05rem;
}

.select-initial-cards-foot .btn {
  height: auto;
  min-height: 3.4rem;
  margin: 0;
  padding: 0 1.8rem;
  border: 0;
  border-radius: .65rem;
  background: var(--me) !important;
  color: #2a0b08 !important;
  font: inherit;
  font-size: 1.15rem;
}

.select-initial-cards-foot .btn:not(.tm-warning + .btn) {
  margin-left: auto;
}

.select-initial-cards-foot .btn:hover:enabled {
  filter: brightness(1.1);
}

.select-initial-cards-foot .btn:disabled {
  background: none !important;
  box-shadow: inset 0 0 0 1px var(--line);
  color: var(--mut) !important;
  opacity: 1;
}
</style>
