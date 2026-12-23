<template>
  <div class="desktop-goals">
    <section v-for="{key, title, facts, rows} in sections"
      :key="key"
      class="desktop-goals-section"
      :aria-labelledby="`desktop-goals-${key}`"
      :data-test="key">
      <h3 :id="`desktop-goals-${key}`" class="desktop-goals-heading">{{ $t(title) }}</h3>
      <p class="desktop-lead" data-test="facts">{{ facts.join(' · ') }}</p>
      <div v-for="row in rows" :key="row.name" class="desktop-item desktop-row" :data-test="row.name">
        <img class="desktop-goals-image" :src="row.image" alt="">
        <div class="desktop-row-text">
          <h4 class="desktop-row-title">{{ row.title }}</h4>
          <div>{{ row.description }}</div>
          <div v-if="row.owner !== undefined" class="desktop-goals-owner" data-test="owner">
            <PlayerShape :color="row.owner.color" />
            {{ row.owner.text }}
          </div>
          <div v-if="row.scores.length > 0" class="desktop-goals-scores">
            <span v-for="{color, score, claimable, label} in row.scores"
              :key="color"
              class="desktop-goals-score"
              :class="{'desktop-goals-score--mine': color === thisPlayer.color, 'desktop-goals-score--claimable': claimable}"
              role="img"
              :aria-label="label"
              :title="label"
              data-test="score">
              <PlayerShape :color="color" />
              {{ claimable ? `${score} ✓` : score }}
            </span>
          </div>
        </div>
        <button v-if="row.action !== undefined"
          type="button"
          class="desktop-row-button"
          :disabled="row.action.blocked !== undefined"
          :title="row.action.blocked"
          :aria-label="`${row.title}: ${row.action.label}`"
          data-test="button"
          @click="row.action.choose">{{ row.action.label }}</button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {getAward, getMilestone} from '@/client/MilestoneAwardManifest';
import {ActionBlocker} from '@/client/components/desktop/ActionBlocker';
import {ActionEntry, ActionMenu} from '@/client/components/desktop/ActionMenu';
import PlayerShape from '@/client/components/desktop/PlayerShape.vue';
import {$t, translateTextWithParams} from '@/client/directives/i18n';
import {Color} from '@/common/Color';
import {AWARD_COSTS, MAX_AWARDS, MAX_MILESTONES, MILESTONE_COST} from '@/common/constants';
import {InputResponse} from '@/common/inputs/InputResponse';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {ClaimedMilestoneModel, MilestoneScore} from '@/common/models/ClaimedMilestoneModel';
import {AwardScore, FundedAwardModel} from '@/common/models/FundedAwardModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {comparing, reversed} from '@/common/utils/Ordering';

type Score = {
  color: Color,
  score: number,
  /** True when the player meets the requirement of the milestone. */
  claimable: boolean,
  /** The player and the score in words, translated. */
  label: string,
};

type Action = {
  /** Translated. */
  label: string,
  /** Why the button is disabled, translated. `undefined` when it is enabled. */
  blocked: string | undefined,
  choose: () => void,
};

/** A milestone or an award. */
type Row = {
  name: string,
  image: string,
  /** Translated. */
  title: string,
  /** Translated. */
  description: string,
  /** The player who claimed or funded it. `text` is translated. */
  owner: {color: Color, text: string} | undefined,
  /** The highest first. Empty once the server stops counting. */
  scores: ReadonlyArray<Score>,
  /** `undefined` when there is nothing to claim or fund. */
  action: Action | undefined,
};

type Section = {
  key: 'milestones' | 'awards',
  /** In English. */
  title: string,
  /** Translated. */
  facts: ReadonlyArray<string>,
  rows: ReadonlyArray<Row>,
};

type GoalEntry = Extract<ActionEntry, {kind: 'claimMilestone' | 'fundAward'}>;

const props = defineProps<{
  playerView: PlayerViewModel;
}>();

const emit = defineEmits<{
  /** The answer to the action menu. */
  respond: [response: InputResponse];
}>();

const thisPlayer = computed(() => props.playerView.thisPlayer);
const menu = computed(() => ActionMenu.from(props.playerView.waitingFor));
const claimMilestone = computed(() => menu.value?.get('claimMilestone'));
const fundAward = computed(() => menu.value?.get('fundAward'));
const blocked = computed(() => ActionBlocker.reason(props.playerView));

const milestonesLeft = computed(() => MAX_MILESTONES - props.playerView.game.milestones.filter(isTaken).length);
const awardsFunded = computed(() => props.playerView.game.awards.filter(isTaken).length);
const awardsLeft = computed(() => MAX_AWARDS - awardsFunded.value);

const sections = computed((): ReadonlyArray<Section> => {
  const {game, players} = props.playerView;
  return [
    {
      key: 'milestones',
      title: 'Milestones',
      facts: [
        // The server never sends this price, and some cards change it.
        ...priceFacts(milestonesLeft.value, undefined, MILESTONE_COST),
        $t('5 points for each'),
      ],
      rows: game.milestones.map(milestoneRow),
    },
    {
      key: 'awards',
      title: 'Awards',
      facts: [
        ...priceFacts(awardsLeft.value, fundAward.value?.cost, AWARD_COSTS[awardsFunded.value]),
        $t(players.length > 2 ? '5 points for first place, 2 for second' : '5 points for first place'),
      ],
      rows: game.awards.map(awardRow),
    },
  ];
});

function isTaken({playerName}: ClaimedMilestoneModel | FundedAwardModel): boolean {
  return playerName !== undefined;
}

/** What the next one costs, and how many are left. `price` is what the server asks for, if it says so. */
function priceFacts(left: number, price: number | undefined, basePrice: number): ReadonlyArray<string> {
  const leftText = translateTextWithParams('Left: ${0}', [String(left)]);
  if (left <= 0) {
    return [leftText];
  }
  const priceText = price === undefined ?
    translateTextWithParams('Base price: ${0} M€', [String(basePrice)]) :
    translateTextWithParams('Price: ${0} M€', [String(price)]);
  return [priceText, leftText];
}

function milestoneRow(milestone: ClaimedMilestoneModel): Row {
  const isClaimable = milestone.scores.some(({color, claimable}) => claimable && color === thisPlayer.value.color);
  return {
    name: milestone.name,
    image: imageOf(milestone.name),
    // Some names have a number that sets them apart from another milestone.
    title: $t(milestone.name.replace(/[0-9]+$/, '')),
    description: $t(getMilestone(milestone.name).description),
    owner: ownerOf(milestone, 'Claimed by ${0}'),
    scores: scoresOf(milestone.scores),
    action: isClaimable && !isTaken(milestone) && milestonesLeft.value > 0 ?
      actionOf(milestone.name, claimMilestone.value, 'Claim') :
      undefined,
  };
}

function awardRow(award: FundedAwardModel): Row {
  return {
    name: award.name,
    image: imageOf(award.name),
    title: $t(award.name),
    description: $t(getAward(award.name).description),
    owner: ownerOf(award, 'Funded by ${0}'),
    scores: scoresOf(award.scores),
    action: !isTaken(award) && awardsLeft.value > 0 ? actionOf(award.name, fundAward.value, 'Fund') : undefined,
  };
}

function imageOf(name: string): string {
  // Turmoil lowers the requirement, which is printed on the image.
  const image = name === 'Terraformer' && props.playerView.game.turmoil !== undefined ? 'terraformer26' : name;
  return `assets/ma/${image.replaceAll(' ', '-').replaceAll('.', '').toLowerCase()}.png`;
}

/** `text` is in English, with `${0}` for the name of the player. */
function ownerOf({playerName, color}: ClaimedMilestoneModel | FundedAwardModel, text: string): Row['owner'] {
  if (playerName === undefined || color === undefined) {
    return undefined;
  }
  // Markdown is the kind of data that is not translated. A name could match a translated word.
  return {color, text: $t({message: text, data: [{type: LogMessageDataType.MARKDOWN, value: playerName}]})};
}

function scoresOf(scores: ReadonlyArray<MilestoneScore | AwardScore>): ReadonlyArray<Score> {
  return scores.toSorted(reversed(comparing(({score}) => score))).map((entry) => {
    const {color, score} = entry;
    const claimable = 'claimable' in entry && entry.claimable;
    const name = color === thisPlayer.value.color ?
      $t('You') :
      props.playerView.players.find((player) => player.color === color)?.name ?? color;
    const label = `${name}: ${score}`;
    return {color, score, claimable, label: claimable ? `${label}, ${$t('requirement met')}` : label};
  });
}

/** `label` is in English. `entry` is `undefined` when the server does not offer the action. */
function actionOf(name: string, entry: GoalEntry | undefined, label: string): Action {
  const index = entry?.input.options.findIndex((option) => option.title === name) ?? -1;
  return {
    label: $t(label),
    blocked: blockedReason(entry, index),
    choose: () => {
      if (entry !== undefined && index >= 0) {
        emit('respond', entry.respond({type: 'or', index, response: {type: 'option'}}));
      }
    },
  };
}

function blockedReason(entry: GoalEntry | undefined, index: number): string | undefined {
  if (blocked.value !== undefined) {
    return $t(blocked.value);
  }
  if (entry === undefined) {
    // The server leaves the action out of the menu only when the player can't pay for it.
    return $t('Not enough M€');
  }
  return index < 0 ? $t('Not available now') : undefined;
}
</script>

<style scoped>
.desktop-goals {
  display: flex;
  flex-direction: column;
  gap: 1.2rem;
}

.desktop-goals-section {
  display: flex;
  flex-direction: column;
  gap: .35rem;
}

.desktop-goals-heading {
  margin: 0;
  color: var(--ink);
  font-size: var(--t-l);
  font-weight: 400;
  line-height: inherit;
}

.desktop-goals-image {
  flex: none;
  width: 5.2rem;
  height: 3.1rem;
  object-fit: contain;
}

.desktop-goals-owner,
.desktop-goals-score {
  display: flex;
  align-items: center;
  gap: .25rem;
}

.desktop-goals-owner {
  color: var(--ink);
}

.desktop-goals-owner svg,
.desktop-goals-score svg {
  flex: none;
  width: var(--i-own);
  height: var(--i-own);
}

.desktop-goals-scores {
  display: flex;
  flex-wrap: wrap;
  gap: .15rem .8rem;
  margin-top: .15rem;
}

.desktop-goals-score--mine {
  color: var(--ink);
}

.desktop-goals-score--claimable {
  color: var(--z);
}
</style>
