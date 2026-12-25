import {expect} from 'chai';
import {ActionLabel} from '@/client/components/overview/ActionLabel';
import {ActionLabeler} from '@/client/components/overview/ActionLabeler';
import {Color} from '@/common/Color';
import {Phase} from '@/common/Phase';
import {fakeGameModel, fakePublicPlayerModel} from '../testHelpers';

type Run = {
  phase: Phase,
  active: Color,
  /** Defaults to three players. */
  players?: ReadonlyArray<Color>,
  passed?: Array<Color>,
  /** Players who still have to choose, while everyone chooses at once. */
  choosing?: ReadonlyArray<Color>,
  /** Players whose timer runs. */
  running?: ReadonlyArray<Color>,
  /** One for every player. */
  expected: ReadonlyArray<ActionLabel>,
};

describe('ActionLabeler', () => {
  const runs: ReadonlyArray<Run> = [
    {phase: Phase.ACTION, active: 'red', expected: ['active', 'next', 'none']},
    {phase: Phase.ACTION, active: 'green', expected: ['next', 'none', 'active']},
    {phase: Phase.ACTION, active: 'red', passed: ['blue'], expected: ['active', 'passed', 'next']},
    {phase: Phase.ACTION, active: 'red', passed: ['blue', 'green'], expected: ['active', 'passed', 'passed']},
    {phase: Phase.ACTION, active: 'red', players: ['red', 'blue'], expected: ['active', 'none']},
    {phase: Phase.DRAFTING, active: 'red', choosing: ['blue'], expected: ['none', 'drafting', 'none']},
    {phase: Phase.RESEARCH, active: 'red', choosing: ['blue', 'green'], expected: ['none', 'researching', 'researching']},
    // The passed players of the last action phase are kept until research ends.
    {phase: Phase.RESEARCH, active: 'red', passed: ['red', 'blue'], choosing: ['blue'], expected: ['none', 'researching', 'none']},
    // World Government Terraforming.
    {phase: Phase.SOLAR, active: 'red', running: ['blue'], expected: ['none', 'active', 'none']},
    // World Government Advisor.
    {phase: Phase.SOLAR, active: 'red', running: ['red'], passed: ['green'], expected: ['active', 'next', 'passed']},
  ];
  for (const run of runs) {
    it('labels the players ' + JSON.stringify(run), () => {
      const players = (run.players ?? ['red', 'blue', 'green']).map((color) => {
        const player = fakePublicPlayerModel({
          color,
          isActive: color === run.active,
          needsToDraft: run.choosing?.includes(color),
          needsToResearch: run.choosing?.includes(color),
        });
        player.timer.running = run.running?.includes(color) ?? false;
        return player;
      });
      const view = {game: fakeGameModel({phase: run.phase, passedPlayers: run.passed ?? []}), players};

      expect(players.map((player) => ActionLabeler.label(player, view))).deep.eq(run.expected);
    });
  }
});
