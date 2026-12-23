import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach} from 'vitest';
import NavRail from '@/client/components/desktop/NavRail.vue';
import {PanelTab} from '@/client/components/desktop/PanelTab';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {MilestoneName} from '@/common/ma/MilestoneName';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import ui from '@/locales/pl/ui.json';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import ownTurn from './fixtures/own-turn.json';
import rivalsTurn from './fixtures/rivals-turn.json';

describe('NavRail', () => {
  useFakeLocalStorage();

  beforeEach(() => PreferencesManager.resetForTest());
  afterEach(() => {
    setTranslationsForTest(undefined);
    global.localStorage.clear();
    PreferencesManager.resetForTest();
  });

  type Overrides = {
    fixture?: unknown,
    /** The titles of the only options in the menu. */
    options?: ReadonlyArray<string>,
    /** The milestones whose requirement this player meets. */
    claimable?: ReadonlyArray<MilestoneName>,
    /** The milestones that a rival claimed. */
    claimed?: ReadonlyArray<MilestoneName>,
  };

  /** A recorded game, where this player has trade ships left and rivals meet the requirement of every milestone. */
  function view({fixture = ownTurn, options = [], claimable = [], claimed = []}: Overrides = {}): PlayerViewModel {
    const playerView = structuredClone(fixture) as PlayerViewModel;
    const {game, thisPlayer, waitingFor} = playerView;
    thisPlayer.fleetSize = 2;
    thisPlayer.tradesThisGeneration = 0;
    if (waitingFor?.type === 'or') {
      waitingFor.options = waitingFor.options.filter(({title}) => typeof title === 'string' && options.includes(title));
    }
    for (const milestone of game.milestones) {
      for (const score of milestone.scores) {
        score.claimable = score.color !== thisPlayer.color || claimable.includes(milestone.name);
      }
      if (claimed.includes(milestone.name)) {
        milestone.playerName = 'player1';
        milestone.color = 'blue';
      }
    }
    return playerView;
  }

  function createWrapper(selected: PanelTab | undefined, playerView = view()) {
    return shallowMount(NavRail, {
      ...globalConfig,
      props: {playerView, tabs: ['now', 'cards', 'colonies', 'goals', 'players'], selected},
    });
  }

  /** What the dots say, by tab. */
  function dots(wrapper: ReturnType<typeof createWrapper>) {
    return Object.fromEntries(wrapper.findAll('button')
      .filter((button) => button.find('[data-test=dot]').exists())
      .map((button) => [button.attributes('data-test'), button.find('[data-test=dot]').attributes('aria-label')]));
  }

  for (const run of [
    {selected: 'cards', expected: ['false', 'true', 'false', 'false', 'false']},
    {selected: undefined, expected: ['false', 'false', 'false', 'false', 'false']},
  ] as const) {
    it('marks only the selected tab ' + JSON.stringify(run), () => {
      const buttons = createWrapper(run.selected).findAll('button');

      expect(buttons.map((button) => button.text())).deep.eq(['Now', 'Cards', 'Colonies', 'Goals', 'Players']);
      expect(buttons.map((button) => button.attributes('aria-pressed'))).deep.eq(run.expected);
    });
  }

  it('reports the chosen tab', async () => {
    const wrapper = createWrapper('now');

    await wrapper.find('[data-test=players]').trigger('click');

    expect(wrapper.emitted('select')).deep.eq([['players']]);
  });

  const TRADE = 'Trade with a colony tile';
  for (const run of [
    {name: 'ships but no trade offered', overrides: {options: ['Pass for this generation']}, expected: {}},
    {name: 'a trade offered', overrides: {options: [TRADE]}, expected: {colonies: 'Trade ship waiting'}},
    {name: 'a claimable milestone that is not offered', overrides: {claimable: ['Mayor']}, expected: {goals: 'Milestone to claim'}},
    {name: 'a milestone that a rival claimed', overrides: {claimable: ['Mayor'], claimed: ['Mayor']}, expected: {}},
    {name: 'no milestones left', overrides: {claimable: ['Mayor'], claimed: ['Builder', 'Planner', 'Gardener']}, expected: {}},
    {name: 'a rival\'s turn', overrides: {fixture: rivalsTurn, claimable: ['Mayor']}, expected: {goals: 'Milestone to claim'}},
    {
      name: 'a trade and a milestone',
      overrides: {options: [TRADE], claimable: ['Mayor']},
      expected: {colonies: 'Trade ship waiting', goals: 'Milestone to claim'},
    },
  ] satisfies ReadonlyArray<{name: string, overrides: Overrides, expected: unknown}>) {
    it('has dots where something waits: ' + run.name, () => {
      expect(dots(createWrapper('now', view(run.overrides)))).deep.eq(run.expected);
    });
  }

  it('has no dot on the selected tab', async () => {
    const wrapper = createWrapper('goals', view({options: [TRADE], claimable: ['Mayor']}));
    expect(Object.keys(dots(wrapper))).deep.eq(['colonies']);

    await wrapper.setProps({selected: undefined});

    expect(Object.keys(dots(wrapper))).deep.eq(['colonies', 'goals']);
  });

  it('removes a dot when the game changes', async () => {
    const wrapper = createWrapper('now', view({options: [TRADE]}));

    await wrapper.setProps({playerView: view()});

    expect(dots(wrapper)).deep.eq({});
  });

  it('has dots in Polish', () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest({...ui});

    expect(dots(createWrapper('now', view({options: [TRADE], claimable: ['Mayor']})))).deep.eq({
      colonies: 'Statek czeka',
      goals: 'Tytuł do wzięcia',
    });
  });
});
