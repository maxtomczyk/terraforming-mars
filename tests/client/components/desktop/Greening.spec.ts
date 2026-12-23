import {expect} from 'chai';
import {Greening} from '@/client/components/desktop/Greening';
import {BoardName} from '@/common/boards/BoardName';
import {fakeGameModel, fakeGameOptionsModel} from '../testHelpers';

const {THARSIS, AMAZONIS_PLANITIA} = BoardName;

describe('Greening', () => {
  for (const run of [
    {name: 'start', boardName: THARSIS, temperature: -30, oxygenLevel: 0, oceans: 0, expected: 0},
    {name: 'design example', boardName: THARSIS, temperature: -14, oxygenLevel: 5, oceans: 4, expected: 0.4076},
    {name: 'only temperature', boardName: THARSIS, temperature: 8, oxygenLevel: 0, oceans: 0, expected: 1 / 3},
    {name: 'only oxygen', boardName: THARSIS, temperature: -30, oxygenLevel: 14, oceans: 0, expected: 1 / 3},
    {name: 'only oceans', boardName: THARSIS, temperature: -30, oxygenLevel: 0, oceans: 9, expected: 1 / 3},
    {name: 'maximum', boardName: THARSIS, temperature: 8, oxygenLevel: 14, oceans: 9, expected: 1},
    {name: 'oceans above maximum', boardName: THARSIS, temperature: -30, oxygenLevel: 0, oceans: 12, expected: 1 / 3},
    {name: 'below minimum', boardName: THARSIS, temperature: -32, oxygenLevel: 0, oceans: 0, expected: 0},
    {name: 'standard maximum', boardName: AMAZONIS_PLANITIA, temperature: 8, oxygenLevel: 14, oceans: 9, expected: 0.8198},
    {name: 'maximum', boardName: AMAZONIS_PLANITIA, temperature: 14, oxygenLevel: 18, oceans: 11, expected: 1},
  ]) {
    it(`${run.name} on ${run.boardName}`, () => {
      const {boardName, temperature, oxygenLevel, oceans} = run;
      const game = fakeGameModel({temperature, oxygenLevel, oceans, gameOptions: fakeGameOptionsModel({boardName})});

      expect(Greening.forGame(game)).closeTo(run.expected, 0.0001);
    });
  }

  it('does not count Venus', () => {
    const values = {temperature: -30, oxygenLevel: 0, oceans: 0};

    expect(Greening.forGame(fakeGameModel({...values, venusScaleLevel: 30}))).eq(0);
  });
});
