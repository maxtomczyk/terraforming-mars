import {expect} from 'chai';
import {DesktopEligibility} from '@/client/components/desktop/DesktopEligibility';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {CardName} from '@/common/cards/CardName';
import {DEFAULT_EXPANSIONS, EXPANSIONS, Expansions} from '@/common/cards/GameModule';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {Phase} from '@/common/Phase';
import {range} from '@/common/utils/utils';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {fakeGameModel, fakeGameOptionsModel, fakePlayerViewModel, fakePublicPlayerModel, fakeSpectatorModel} from '../testHelpers';

type State = {
  playerCount?: number;
  phase?: Phase;
  setup?: boolean;
  expansions?: Expansions;
};

/** A four-player game in the action phase, unless `state` says otherwise. */
function createView(state: State = {}): PlayerViewModel {
  const thisPlayer = fakePublicPlayerModel({tableau: state.setup ? [] : [{name: CardName.CREDICOR}]});
  const rivals = range((state.playerCount ?? 4) - 1).map(() => fakePublicPlayerModel());
  return fakePlayerViewModel({
    thisPlayer,
    players: [thisPlayer, ...rivals],
    game: fakeGameModel({
      phase: state.phase ?? Phase.ACTION,
      gameOptions: fakeGameOptionsModel({expansions: state.expansions ?? DEFAULT_EXPANSIONS}),
    }),
  });
}

describe('DesktopEligibility', () => {
  useFakeLocalStorage();

  beforeEach(() => {
    PreferencesManager.resetForTest();
    PreferencesManager.INSTANCE.set('desktop_ui', true);
  });
  afterEach(() => {
    global.localStorage.clear();
    PreferencesManager.resetForTest();
  });

  it('not eligible when the preference is off', () => {
    PreferencesManager.INSTANCE.set('desktop_ui', false);

    expect(DesktopEligibility.isEligible(createView())).is.false;
  });

  it('not eligible during setup', () => {
    expect(DesktopEligibility.isEligible(createView({setup: true}))).is.false;
  });

  for (const run of [
    {playerCount: 1, expected: true},
    {playerCount: 2, expected: true},
    {playerCount: 3, expected: true},
    {playerCount: 4, expected: true},
    {playerCount: 5, expected: true},
    {playerCount: 6, expected: true},
  ] as const) {
    it('player count ' + JSON.stringify(run), () => {
      expect(DesktopEligibility.isEligible(createView({playerCount: run.playerCount}))).eq(run.expected);
    });
  }

  for (const run of [
    {name: 'without a corporation', setup: true, desktopUi: true, phase: Phase.RESEARCH, expected: true},
    {name: 'in the initial draft', setup: true, desktopUi: true, phase: Phase.INITIALDRAFTING, expected: true},
    {name: 'with a corporation', setup: false, desktopUi: true, phase: Phase.RESEARCH, expected: false},
    {name: 'when the preference is off', setup: true, desktopUi: false, phase: Phase.RESEARCH, expected: false},
    {name: 'when the game is over', setup: true, desktopUi: true, phase: Phase.END, expected: false},
  ]) {
    it('setup ' + run.name, () => {
      PreferencesManager.INSTANCE.set('desktop_ui', run.desktopUi);

      expect(DesktopEligibility.isSetup(createView({setup: run.setup, phase: run.phase}))).eq(run.expected);
    });
  }

  for (const phase of Object.values(Phase)) {
    it(`phase ${phase}`, () => {
      expect(DesktopEligibility.isEligible(createView({phase}))).eq(phase !== Phase.END);
    });
  }

  it('eligible with the base game alone', () => {
    const expansions = {...DEFAULT_EXPANSIONS, corpera: false};

    expect(DesktopEligibility.isEligible(createView({expansions}))).is.true;
  });

  for (const expansion of EXPANSIONS) {
    it(`eligible with expansion ${expansion}`, () => {
      const expansions = {...DEFAULT_EXPANSIONS, [expansion]: true};

      expect(DesktopEligibility.isEligible(createView({expansions}))).is.true;
    });
  }

  for (const run of [
    {name: 'in a game', desktopUi: true, phase: Phase.ACTION, expected: true},
    {name: 'during setup', desktopUi: true, phase: Phase.RESEARCH, expected: true},
    {name: 'when the preference is off', desktopUi: false, phase: Phase.ACTION, expected: false},
    {name: 'when the game is over', desktopUi: true, phase: Phase.END, expected: false},
  ]) {
    it('spectator ' + run.name, () => {
      PreferencesManager.INSTANCE.set('desktop_ui', run.desktopUi);

      const spectator = {...fakeSpectatorModel(), game: fakeGameModel({phase: run.phase})};

      expect(DesktopEligibility.isSpectatorEligible(spectator)).eq(run.expected);
    });
  }
});
