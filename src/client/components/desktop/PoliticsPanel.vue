<template>
  <div class="desktop-politics">
    <p v-if="lead.length > 0" class="desktop-lead" data-test="lead">{{ lead.join(' · ') }}</p>
    <div v-for="{key, title, holders} in facts" :key="key" class="desktop-lead desktop-politics-line" :data-test="key">
      {{ title }}:
      <span v-for="{color, text, label} in holders"
        :key="color"
        class="desktop-politics-holder"
        role="img"
        :aria-label="label"
        :title="label"
        data-test="holder">
        <PlayerShape :color="color" />
        {{ text }}
      </span>
      <span v-if="holders.length === 0">{{ $t('none') }}</span>
    </div>
    <div v-for="row in partyRows" :key="row.name" class="desktop-item" :data-test="row.name">
      <div class="desktop-row">
        <img class="desktop-politics-image" :src="row.image" alt="">
        <div class="desktop-row-text">
          <h3 class="desktop-row-title">{{ row.title }}</h3>
          <div v-if="row.status.length > 0" class="desktop-politics-status" data-test="status">{{ row.status.join(' · ') }}</div>
          <div v-for="effect in row.effects" :key="effect" data-test="effect">{{ effect }}</div>
          <div v-if="row.leader !== undefined" class="desktop-politics-line" data-test="leader">
            {{ $t('Party leader') }}:
            <span class="desktop-politics-holder">
              <PlayerShape :color="row.leader" />
              {{ nameOf(row.leader) }}
            </span>
          </div>
          <div v-if="row.delegates.length > 0" class="desktop-politics-delegates">
            <span v-for="{color, number, label} in row.delegates"
              :key="color"
              class="desktop-politics-delegates"
              role="img"
              :aria-label="label"
              :title="label"
              data-test="delegates">
              <span v-for="index in number" :key="index" class="desktop-politics-delegate">
                <img src="assets/misc/delegate.png" alt="">
                <PlayerShape :color="color" />
              </span>
            </span>
          </div>
        </div>
        <button v-if="thisPlayer !== undefined"
          type="button"
          class="desktop-row-button"
          :disabled="row.blocked !== undefined"
          :title="row.blocked ?? price"
          :aria-label="`${row.title}: ${[$t('Send delegate'), row.blocked ?? price].filter(Boolean).join(', ')}`"
          data-test="send"
          @click="sendDelegate(row.name)">{{ $t('Send') }}</button>
      </div>
      <div v-if="row.action !== undefined" class="desktop-row" data-test="policy-action">
        <div class="desktop-row-text">
          <div data-test="effect">{{ row.action.description }}</div>
          <div v-if="row.action.users.length > 0" class="desktop-politics-line" data-test="users">
            {{ $t('Action used by') }}:
            <span v-for="{color, text, label} in row.action.users"
              :key="color"
              class="desktop-politics-holder"
              role="img"
              :aria-label="label"
              :title="label"
              data-test="holder">
              <PlayerShape :color="color" />
              {{ text }}
            </span>
          </div>
        </div>
        <button v-if="thisPlayer !== undefined"
          type="button"
          class="desktop-row-button"
          :disabled="row.action.blocked !== undefined"
          :title="row.action.blocked"
          :aria-label="`${$t('Use')}: ${row.action.description}`"
          data-test="use"
          @click="usePolicy">{{ $t('Use') }}</button>
      </div>
    </div>
    <p v-if="eventRows.length > 0" class="desktop-lead">{{ $t('Global Events') }}</p>
    <div v-for="event in eventRows" :key="event.key" class="desktop-item desktop-row" :data-test="event.key">
      <img class="desktop-row-icon" src="assets/parties/globalEvent.png" alt="">
      <div class="desktop-row-text">
        <h3 class="desktop-row-title">{{ event.title }}</h3>
        <div class="desktop-politics-status" data-test="time">{{ event.time }}</div>
        <div data-test="description">{{ event.description }}</div>
        <div v-if="event.delegate !== undefined" data-test="delegate">{{ event.delegate }}</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {ActionBlocker} from '@/client/components/desktop/ActionBlocker';
import {ActionMenu} from '@/client/components/desktop/ActionMenu';
import {DesktopView} from '@/client/components/desktop/DesktopView';
import PlayerShape from '@/client/components/desktop/PlayerShape.vue';
import {POLICY_ACTIONS} from '@/client/components/desktop/PolicyActions';
import {$t, translateTextWithParams} from '@/client/directives/i18n';
import {getAgendaOrThrow} from '@/client/turmoil/ClientAgendaManifest';
import {getGlobalEventOrThrow} from '@/client/turmoil/ClientGlobalEventManifest';
import {Color} from '@/common/Color';
import {POLITICAL_AGENDAS_MAX_ACTION_USES} from '@/common/constants';
import {InputResponse} from '@/common/inputs/InputResponse';
import {PartyModel, PoliticalAgendasModel, TurmoilModel} from '@/common/models/TurmoilModel';
import {PartyName} from '@/common/turmoil/PartyName';
import {Agenda} from '@/common/turmoil/Types';

/** A player, or the neutral player, next to their name or number. */
type Holder = {
  color: Color,
  /** Shown after the shape of the player. Empty when the shape is enough. */
  text: string,
  /** The same in words, translated. */
  label: string,
};

type Fact = {
  key: 'chairman' | 'influence' | 'lobby' | 'reserve',
  /** Translated. */
  title: string,
  holders: ReadonlyArray<Holder>,
};

/** The action that the ruling policy gives to every player. */
type PolicyAction = {
  /** Translated. */
  description: string,
  /** The players who took it in this generation, and how many times. */
  users: ReadonlyArray<Holder>,
  /** Why this player can't take it now, translated. `undefined` when they can. */
  blocked: string | undefined,
};

type PartyRow = {
  name: PartyName,
  image: string,
  /** Translated. */
  title: string,
  /** Whether the party rules or is dominant, translated. */
  status: ReadonlyArray<string>,
  /** What the party does when it rules, translated. */
  effects: ReadonlyArray<string>,
  leader: Color | undefined,
  /** Includes the leader. `label` is translated. */
  delegates: ReadonlyArray<{color: Color, number: number, label: string}>,
  /** Why this player can't send a delegate here now, translated. `undefined` when they can. */
  blocked: string | undefined,
  /** `undefined` unless the party rules and its policy is an action. */
  action: PolicyAction | undefined,
};

type EventRow = {
  key: EventKey,
  /** Translated. */
  title: string,
  /** When the event takes effect, translated. */
  time: string,
  /** Translated. */
  description: string,
  /** The party that a neutral delegate will join, translated. `undefined` when that delegate is already there. */
  delegate: string | undefined,
};

type EventKey = 'current' | 'coming' | 'distant';

/** When each event takes effect, in English. The first one is the soonest. */
const EVENT_TIMES: ReadonlyArray<readonly [EventKey, string]> = [
  ['current', 'Current: after this generation'],
  ['coming', 'Coming: after the next generation'],
  ['distant', 'Distant: two generations from now'],
];

const AGENDA_KEYS: Readonly<Record<PartyName, keyof PoliticalAgendasModel>> = {
  [PartyName.MARS]: 'marsFirst',
  [PartyName.SCIENTISTS]: 'scientists',
  [PartyName.UNITY]: 'unity',
  [PartyName.KELVINISTS]: 'kelvinists',
  [PartyName.REDS]: 'reds',
  [PartyName.GREENS]: 'greens',
};

const props = defineProps<{
  playerView: DesktopView;
  turmoil: TurmoilModel;
}>();

const emit = defineEmits<{
  /** The answer to the action menu. */
  respond: [response: InputResponse];
}>();

const thisPlayer = computed(() => props.playerView.thisPlayer);
const menu = computed(() => ActionMenu.from(props.playerView.waitingFor));
const delegateEntry = computed(() => menu.value?.get('sendDelegate'));
const policyEntry = computed(() => menu.value?.get('partyAction'));
const blocked = computed(() => ActionBlocker.reason(props.playerView));

/** What this player's next delegate costs, translated. `undefined` when the server doesn't say. */
const price = computed((): string | undefined => {
  if (thisPlayer.value !== undefined && props.turmoil.lobby.includes(thisPlayer.value.color)) {
    return $t('Your delegate in the lobby is free');
  }
  const cost = delegateEntry.value?.cost;
  return cost === undefined ? undefined : translateTextWithParams('A delegate costs ${0} M€', [String(cost)]);
});

const lead = computed((): ReadonlyArray<string> => {
  const {current} = props.turmoil;
  return [
    ...(current === undefined ? [] : [translateTextWithParams('Next event: ${0}', [current])]),
    ...(price.value === undefined ? [] : [price.value]),
  ];
});

const facts = computed((): ReadonlyArray<Fact> => {
  const {chairman, lobby, reserve} = props.turmoil;
  return [
    {
      key: 'chairman',
      title: $t('Chairman'),
      holders: chairman === undefined ? [] : [{color: chairman, text: nameOf(chairman), label: nameOf(chairman)}],
    },
    {
      key: 'influence',
      title: $t('Influence points'),
      holders: props.playerView.players.map(({color, influence}) => counted(color, influence)),
    },
    {
      key: 'lobby',
      title: $t('Lobby'),
      holders: lobby.map((color) => ({color, text: '', label: nameOf(color)})),
    },
    {
      key: 'reserve',
      title: $t('Reserve'),
      holders: reserve.map(({color, number}) => counted(color, number)),
    },
  ];
});

const partyRows = computed((): ReadonlyArray<PartyRow> => props.turmoil.parties.map((party) => {
  const {name, partyLeader, delegates} = party;
  const {ruling, dominant, politicalAgendas} = props.turmoil;
  const agenda = politicalAgendas?.[AGENDA_KEYS[name]];
  const action = agenda !== undefined && name === ruling && POLICY_ACTIONS.has(agenda.policyId) ? policyActionOf(agenda) : undefined;
  return {
    name,
    image: `assets/parties/${name.toLowerCase().replace(' ', '-')}.png`,
    title: $t(name),
    status: [
      ...(name === ruling ? [$t('Ruling Party')] : []),
      ...(name === dominant ? [$t('Dominant Party')] : []),
    ],
    effects: agenda === undefined ? [] : [
      ...(action === undefined ? [policyOf(agenda)] : []),
      translateTextWithParams('Bonus: ${0}', [getAgendaOrThrow(agenda.bonusId).description]),
    ],
    leader: partyLeader,
    delegates: delegates.map(({color, number}) => ({color, number, label: counted(color, number).label})),
    blocked: sendBlocked(party),
    action,
  };
}));

const eventRows = computed((): ReadonlyArray<EventRow> => EVENT_TIMES.flatMap(([key, time]) => {
  const name = props.turmoil[key];
  if (name === undefined) {
    return [];
  }
  const {description, currentDelegate} = getGlobalEventOrThrow(name);
  return [{
    key,
    title: $t(name),
    time: $t(time),
    description: $t(description),
    delegate: key === 'current' ? undefined : translateTextWithParams('A neutral delegate will join: ${0}', [currentDelegate]),
  }];
}));

function nameOf(color: Color): string {
  if (color === 'neutral') {
    return $t('Neutral');
  }
  return color === thisPlayer.value?.color ?
    $t('You') :
    props.playerView.players.find((player) => player.color === color)?.name ?? color;
}

function counted(color: Color, count: number): Holder {
  return {color, text: String(count), label: `${nameOf(color)}: ${count}`};
}

function policyOf({policyId}: Agenda): string {
  return translateTextWithParams('Policy: ${0}', [getAgendaOrThrow(policyId).description]);
}

function sendBlocked({name}: PartyModel): string | undefined {
  if (blocked.value !== undefined) {
    return $t(blocked.value);
  }
  if (delegateEntry.value === undefined) {
    // The server offers this action to everyone who has a delegate and can pay for it.
    const hasDelegate = props.turmoil.reserve.some(({color}) => color === thisPlayer.value?.color);
    return $t(hasDelegate ? 'Not enough M€' : 'You have no delegates left');
  }
  return delegateEntry.value.input.parties.includes(name) ? undefined : $t('Not available now');
}

function policyActionOf(agenda: Agenda): PolicyAction {
  // Each policy counts in one of these ways.
  const users = props.turmoil.policyActionUsers.map(({color, turmoilPolicyActionUsed, politicalAgendasActionUsedCount}) => ({
    color,
    count: politicalAgendasActionUsedCount + (turmoilPolicyActionUsed ? 1 : 0),
    isUsedUp: turmoilPolicyActionUsed || politicalAgendasActionUsedCount >= POLITICAL_AGENDAS_MAX_ACTION_USES,
  }));
  const isUsedUp = users.some((user) => user.isUsedUp && user.color === thisPlayer.value?.color);
  return {
    description: policyOf(agenda),
    users: users.filter(({count}) => count > 0).map(({color, count}) => counted(color, count)),
    blocked: policyBlocked(isUsedUp),
  };
}

function policyBlocked(isUsedUp: boolean): string | undefined {
  // Unlike the other reasons, this one lasts until the next generation.
  if (isUsedUp) {
    return $t('Already used in this generation');
  }
  if (blocked.value !== undefined) {
    return $t(blocked.value);
  }
  // Provisional: Q6. The server doesn't say why it does not offer the action.
  return policyEntry.value === undefined ? $t('Not available now') : undefined;
}

function sendDelegate(partyName: PartyName) {
  if (delegateEntry.value !== undefined) {
    emit('respond', delegateEntry.value.respond({type: 'party', partyName}));
  }
}

function usePolicy() {
  if (policyEntry.value !== undefined) {
    emit('respond', policyEntry.value.respond({type: 'option'}));
  }
}
</script>

<style scoped>
.desktop-politics {
  display: flex;
  flex-direction: column;
  gap: .35rem;
}

.desktop-politics-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .15rem .6rem;
}

.desktop-politics-holder {
  display: flex;
  align-items: center;
  gap: .25rem;
  color: var(--ink);
}

.desktop-politics-holder svg,
.desktop-politics-delegate svg {
  flex: none;
  width: var(--i-own);
  height: var(--i-own);
}

.desktop-politics-image {
  flex: none;
  width: 4.4rem;
  height: 3.1rem;
  object-fit: contain;
}

.desktop-politics-status {
  color: var(--ink);
}

.desktop-politics-delegates {
  display: flex;
  flex-wrap: wrap;
  gap: .25rem;
}

.desktop-row-text > .desktop-politics-delegates {
  margin-top: .25rem;
}

.desktop-politics-delegate {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: .1rem;
  min-width: 1.65rem;
  height: 1.65rem;
  padding: 0 .2rem;
  border-radius: .3rem;
  background: var(--panel);
}

.desktop-politics-delegate img {
  width: 1.05rem;
  height: 1.35rem;
}
</style>
