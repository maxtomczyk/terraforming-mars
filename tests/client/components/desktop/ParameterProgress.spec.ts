import {expect} from 'chai';
import {ParameterProgress} from '@/client/components/desktop/ParameterProgress';
import {BoardName} from '@/common/boards/BoardName';
import {GameModel} from '@/common/models/GameModel';
import {fakeGameModel, fakeGameOptionsModel} from '../testHelpers';

const {THARSIS, AMAZONIS_PLANITIA} = BoardName;

describe('ParameterProgress', () => {
  function forGame(values: Partial<GameModel>, boardName: BoardName = THARSIS, venus = true) {
    const gameOptions = fakeGameOptionsModel({boardName});
    gameOptions.expansions.venus = venus;
    return ParameterProgress.forGame(fakeGameModel({...values, gameOptions}));
  }

  for (const run of [
    {venus: false, expected: ['temperature', 'oxygen', 'oceans']},
    {venus: true, expected: ['temperature', 'oxygen', 'oceans', 'venus']},
  ]) {
    it('has the parameters in play ' + JSON.stringify(run), () => {
      expect(forGame({}, THARSIS, run.venus).map((progress) => progress.parameter)).deep.eq(run.expected);
    });
  }

  for (const run of [
    {boardName: THARSIS, values: {temperature: -30, oxygenLevel: 0, oceans: 0, venusScaleLevel: 0}, expected: {
      current: ['−30°C', '0%', '0 of 9', '0%'],
      steps: ['0/19', '0/14', '0/9', '0/15'],
      nextBonusStep: [2, 7, undefined, 3],
    }},
    {boardName: THARSIS, values: {temperature: -14, oxygenLevel: 5, oceans: 4, venusScaleLevel: 8}, expected: {
      current: ['−14°C', '5%', '4 of 9', '8%'],
      steps: ['8/19', '5/14', '4/9', '4/15'],
      nextBonusStep: [14, 7, undefined, 7],
    }},
    {boardName: THARSIS, values: {temperature: 8, oxygenLevel: 14, oceans: 9, venusScaleLevel: 30}, expected: {
      current: ['8°C', '14%', '9 of 9', '30%'],
      steps: ['19/19', '14/14', '9/9', '15/15'],
      nextBonusStep: [undefined, undefined, undefined, undefined],
    }},
    {boardName: AMAZONIS_PLANITIA, values: {temperature: -14, oxygenLevel: 8, oceans: 10, venusScaleLevel: 31}, expected: {
      current: ['−14°C', '8%', '10 of 11', '31%'],
      steps: ['8/22', '8/18', '10/11', '16/18'],
      nextBonusStep: [8, 10, undefined, undefined],
    }},
  ]) {
    it('shows progress ' + JSON.stringify(run.values), () => {
      const all = forGame(run.values, run.boardName);

      expect(all.map((progress) => progress.current)).deep.eq(run.expected.current);
      expect(all.map((progress) => `${progress.stepsReached}/${progress.steps}`)).deep.eq(run.expected.steps);
      expect(all.map((progress) => progress.nextBonusStep)).deep.eq(run.expected.nextBonusStep);
    });
  }

  it('tells what remains', () => {
    const remainders = (values: Partial<GameModel>) => forGame(values).map((progress) => progress.remainder);

    expect(remainders({temperature: 2, oxygenLevel: 9, oceans: 4, venusScaleLevel: 16}))
      .deep.eq(['Maximum: 8°C', 'Maximum: 14%', 'Left: 5', 'Maximum: 30%']);
    expect(remainders({temperature: 8, oxygenLevel: 14, oceans: 9, venusScaleLevel: 30}))
      .deep.eq(['Maximum reached', 'Maximum reached', 'Maximum reached', 'Maximum reached']);
  });
});
