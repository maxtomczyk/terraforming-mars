import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach} from 'vitest';
import GameInfoBox from '@/client/components/desktop/GameInfoBox.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {Color} from '@/common/Color';
import {Phase} from '@/common/Phase';
import pl from '@/locales/pl/ui.json';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import {fakeGameModel, fakePlayerViewModel, fakePublicPlayerModel} from '../testHelpers';

type State = {
  phase: Phase,
  active: Color,
  /** Players who still have to draft. */
  drafting?: ReadonlyArray<Color>,
  /** Players who still have to buy cards. The server sends true for everyone outside the research phase. */
  researching?: ReadonlyArray<Color>,
  /** Players whose timer runs. */
  running?: ReadonlyArray<Color>,
};

describe('GameInfoBox', () => {
  useFakeLocalStorage();

  beforeEach(() => {
    PreferencesManager.resetForTest();
  });
  afterEach(() => {
    setTranslationsForTest(undefined);
    global.localStorage.clear();
    PreferencesManager.resetForTest();
  });

  /** A game seen by blue. */
  function createWrapper(state: State) {
    const players = ([['red', 'Ola'], ['blue', 'Iga'], ['green', 'Marek']] as const).map(([color, name]) => {
      const player = fakePublicPlayerModel({
        color,
        name,
        isActive: color === state.active,
        needsToDraft: state.drafting?.includes(color),
        needsToResearch: state.researching?.includes(color) ?? true,
      });
      player.timer.running = state.running?.includes(color) ?? false;
      return player;
    });
    const game = fakeGameModel({name: 'Rdza', generation: 6, deckSize: 182, discardPileSize: 24, phase: state.phase});
    return shallowMount(GameInfoBox, {
      ...globalConfig,
      props: {playerView: fakePlayerViewModel({game, players, thisPlayer: players[1]})},
    });
  }

  it('shows the game name and the piles', () => {
    const wrapper = createWrapper({phase: Phase.ACTION, active: 'blue'});

    expect(wrapper.find('h1').text()).eq('Rdza');
    expect(wrapper.find('[data-test=deck]').text()).eq('Deck 182, discarded 24');
  });

  // In the phases where `isActive` is stale, it is set for a player who isn't deciding.
  const runs: ReadonlyArray<State & {expected: string}> = [
    {phase: Phase.ACTION, active: 'blue', expected: 'Generation 6, your turn'},
    {phase: Phase.ACTION, active: 'red', expected: 'Generation 6, playing: Ola'},
    {phase: Phase.PRELUDES, active: 'red', expected: 'Generation 6, playing: Ola'},
    {phase: Phase.DRAFTING, active: 'red', drafting: ['blue', 'green'], expected: 'Generation 6, choosing a card: you, Marek'},
    {phase: Phase.RESEARCH, active: 'red', researching: ['blue', 'green'], expected: 'Generation 6, researching: you, Marek'},
    {phase: Phase.RESEARCH, active: 'blue', researching: ['red'], expected: 'Generation 6, researching: Ola'},
    {phase: Phase.SOLAR, active: 'red', running: ['blue'], expected: 'Generation 6, your turn'},
    {phase: Phase.SOLAR, active: 'blue', running: ['red'], expected: 'Generation 6, playing: Ola'},
    {phase: Phase.SOLAR, active: 'blue', running: [], expected: 'Generation 6'},
  ];
  for (const run of runs) {
    it('shows whose turn it is ' + JSON.stringify(run), () => {
      expect(createWrapper(run).find('[data-test=turn]').text()).eq(run.expected);
    });
  }

  it('follows the players while everyone chooses at once', async () => {
    const wrapper = createWrapper({phase: Phase.RESEARCH, active: 'red', researching: ['blue', 'green']});
    const playerView = wrapper.props('playerView');

    // `WaitingFor` replaces only the players then.
    await wrapper.setProps({playerView: {
      ...playerView,
      players: playerView.players.map((player) => ({...player, needsToResearch: player.color === 'blue'})),
    }});

    expect(wrapper.find('[data-test=turn]').text()).eq('Generation 6, researching: you');
  });

  it('is translated', () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest({...pl, 'Generation ${0}': 'Pokolenie ${0}'});
    const wrapper = createWrapper({phase: Phase.ACTION, active: 'red'});

    expect(wrapper.find('[data-test=turn]').text()).eq('Pokolenie 6, gra: Ola');
    expect(wrapper.find('[data-test=deck]').text()).eq('Talia 182, odrzucone 24');
  });
});
