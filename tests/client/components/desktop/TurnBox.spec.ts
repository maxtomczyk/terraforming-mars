import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach} from 'vitest';
import TurnBox from '@/client/components/desktop/TurnBox.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {Color} from '@/common/Color';
import {PlayerInputModel} from '@/common/models/PlayerInputModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import pl from '@/locales/pl/ui.json';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import {fakeGameModel, fakeGameOptionsModel, fakePlayerViewModel, fakePublicPlayerModel} from '../testHelpers';
import buying from './fixtures/buying.json';
import ownTurn from './fixtures/own-turn.json';
import placement from './fixtures/placement.json';

const PLACEMENT = placement.waitingFor as unknown as PlayerInputModel;
const BUYING = buying.waitingFor as unknown as PlayerInputModel;

const PASS = 'Pass for this generation';
const END_TURN = 'End Turn';
const UNDO = 'Undo last action';

type State = {
  waitingFor?: PlayerInputModel,
  active?: Color,
  actionsTaken?: number,
  passed?: ReadonlyArray<Color>,
  fastMode?: boolean,
  undoOption?: boolean,
};

describe('TurnBox', () => {
  useFakeLocalStorage();

  beforeEach(() => {
    PreferencesManager.resetForTest();
  });
  afterEach(() => {
    setTranslationsForTest(undefined);
    global.localStorage.clear();
    PreferencesManager.resetForTest();
  });

  /** An action menu with only these options. */
  function menu(...titles: ReadonlyArray<string>): PlayerInputModel {
    const options = titles.map((title) => ({type: 'option', title, buttonLabel: title}));
    return {type: 'or', title: 'Take your next action', buttonLabel: 'Take action', options} as PlayerInputModel;
  }

  /** A game seen by blue. */
  function view(state: State): PlayerViewModel {
    const players = ([['red', 'Ola'], ['blue', 'Iga'], ['green', 'Marek']] as const).map(([color, name]) => fakePublicPlayerModel({
      color,
      name,
      isActive: color === (state.active ?? 'blue'),
      actionsTakenThisRound: color === 'blue' ? state.actionsTaken ?? 0 : 0,
    }));
    const game = fakeGameModel({
      passedPlayers: state.passed ?? [],
      gameOptions: fakeGameOptionsModel({fastModeOption: state.fastMode ?? false, undoOption: state.undoOption ?? true}),
    });
    return {...fakePlayerViewModel({game, players, thisPlayer: players[1]}), waitingFor: state.waitingFor};
  }

  function createWrapper(playerView: PlayerViewModel) {
    return mount(TurnBox, {...globalConfig, props: {playerView, compact: false}});
  }

  type Wrapper = ReturnType<typeof createWrapper>;

  /** The tooltip of a disabled button. `undefined` when the button is enabled. */
  function blocked(wrapper: Wrapper, button: 'undo' | 'end-turn'): string | undefined {
    const {disabled, title} = wrapper.find(`[data-test=${button}]`).attributes();
    return disabled === undefined ? undefined : title;
  }

  for (const run of [
    {button: 'end-turn', title: END_TURN},
    {button: 'undo', title: UNDO},
  ]) {
    it('answers the menu of a real game: ' + run.title, async () => {
      const wrapper = createWrapper(structuredClone(ownTurn) as unknown as PlayerViewModel);

      await wrapper.find(`[data-test=${run.button}]`).trigger('click');

      const index = ownTurn.waitingFor.options.findIndex((option) => option.title === run.title);
      expect(wrapper.emitted('respond')).deep.eq([[{type: 'or', index, response: {type: 'option'}}]]);
    });
  }

  const runs: ReadonlyArray<{name: string, state: State, expected: {status: string, endTurn?: string, undo?: string}}> = [
    {
      name: 'after an action',
      state: {waitingFor: menu(END_TURN, PASS, UNDO), actionsTaken: 1},
      expected: {status: 'Action 2'},
    },
    {
      name: 'before the first action',
      state: {waitingFor: menu(PASS)},
      expected: {status: 'Action 1', endTurn: 'Take an action first, or pass', undo: 'No action to undo in this turn'},
    },
    {
      name: 'everyone else has passed',
      state: {waitingFor: menu(PASS, UNDO), actionsTaken: 4, passed: ['red', 'green']},
      expected: {status: 'Action 5', endTurn: 'Everyone else has passed. Keep playing, or pass.'},
    },
    {
      name: 'fast mode',
      state: {waitingFor: menu(PASS, UNDO), actionsTaken: 1, fastMode: true},
      expected: {status: 'Action 2', endTurn: 'Not available in fast mode'},
    },
    {
      name: 'Head Start',
      state: {waitingFor: menu('Standard projects')},
      expected: {status: 'Head Start', endTurn: 'Not available during Head Start', undo: 'Not available during Head Start'},
    },
    {
      name: 'placing a tile',
      state: {waitingFor: PLACEMENT, actionsTaken: 1},
      expected: {status: 'Choose a space on the map', endTurn: 'Choose a space on the map first', undo: 'Choose a space on the map first'},
    },
    {
      name: 'another prompt',
      state: {waitingFor: BUYING},
      expected: {status: 'Decision needed', endTurn: 'Make the current decision first', undo: 'Make the current decision first'},
    },
    {
      name: 'a prompt that is already answered',
      state: {waitingFor: {...BUYING, optional: true}},
      expected: {status: 'Waiting for other players', endTurn: 'Waiting for other players', undo: 'Waiting for other players'},
    },
    {
      name: 'a rival\'s turn',
      state: {active: 'red'},
      expected: {status: 'Ola is playing', endTurn: 'Not your turn', undo: 'Not your turn'},
    },
    {
      name: 'a rival decides during the own turn',
      state: {active: 'blue'},
      expected: {status: 'Waiting for other players', endTurn: 'Waiting for other players', undo: 'Waiting for other players'},
    },
  ];
  for (const run of runs) {
    it('says what happens and why a button is disabled: ' + run.name, async () => {
      const wrapper = createWrapper(view(run.state));

      expect(wrapper.find('[data-test=status]').text()).eq(run.expected.status);
      expect(blocked(wrapper, 'end-turn')).eq(run.expected.endTurn);
      expect(blocked(wrapper, 'undo')).eq(run.expected.undo);
    });
  }

  it('has no undo button when the game does not allow undo', () => {
    const wrapper = createWrapper(view({waitingFor: menu(END_TURN, PASS), actionsTaken: 1, undoOption: false}));

    expect(wrapper.find('[data-test=undo]').exists()).to.be.false;
    expect(blocked(wrapper, 'end-turn')).to.be.undefined;
  });

  it('shows the warnings about undo only when undo is possible', async () => {
    const wrapper = createWrapper(structuredClone(ownTurn) as unknown as PlayerViewModel);
    expect(wrapper.find('[data-test=warnings]').text()).to.contain('Undo is best effort only.');

    await wrapper.setProps({playerView: view({waitingFor: menu(PASS)})});

    expect(wrapper.find('[data-test=warnings]').exists()).to.be.false;
  });

  it('passes on the second click only', async () => {
    const wrapper = createWrapper(view({waitingFor: menu(END_TURN, PASS)}));
    const pass = wrapper.find('[data-test=pass]');

    await pass.trigger('click');
    expect(wrapper.emitted('respond')).to.be.undefined;
    expect(pass.text()).eq('Are you sure?');

    await pass.trigger('click');
    expect(wrapper.emitted('respond')).deep.eq([[{type: 'or', index: 1, response: {type: 'option'}}]]);
  });

  it('forgets the first click when a new prompt arrives', async () => {
    const wrapper = createWrapper(view({waitingFor: menu(PASS)}));
    await wrapper.find('[data-test=pass]').trigger('click');

    await wrapper.setProps({playerView: {...view({waitingFor: menu(PASS)}), requestId: 'next'}});

    expect(wrapper.find('[data-test=pass]').text()).eq('Pass');
  });

  it('is translated', async () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest({...pl, 'Ola': 'Fala'});
    const wrapper = createWrapper(structuredClone(ownTurn) as unknown as PlayerViewModel);
    expect(wrapper.findAll('button').map((button) => button.text())).deep.eq(['Cofnij', 'Zakończ turę', 'Pas']);
    expect(blocked(wrapper, 'end-turn')).to.be.undefined;

    await wrapper.setProps({playerView: view({active: 'red'})});

    expect(wrapper.find('[data-test=status]').text()).eq('Gra Ola');
    expect(blocked(wrapper, 'end-turn')).eq('To nie Twoja tura');
  });
});
