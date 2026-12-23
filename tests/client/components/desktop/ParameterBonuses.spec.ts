import {expect} from 'chai';
import {ParameterBonuses} from '@/client/components/desktop/ParameterBonuses';
import {BoardName} from '@/common/boards/BoardName';
import {getGlobalParameterMaximums} from '@/common/boards/GlobalParameterMaximums';

const {THARSIS, AMAZONIS_PLANITIA} = BoardName;

describe('ParameterBonuses', () => {
  for (const boardName of Object.values(BoardName)) {
    it(`no next bonus at the maximums of ${boardName}`, () => {
      const maximums = getGlobalParameterMaximums(boardName);

      expect(ParameterBonuses.next(boardName, 'temperature', maximums.temperature)).is.undefined;
      expect(ParameterBonuses.next(boardName, 'oxygen', maximums.oxygen)).is.undefined;
      expect(ParameterBonuses.next(boardName, 'venus', maximums.venus)).is.undefined;
    });
  }

  for (const run of [
    {boardName: THARSIS, parameter: 'temperature', value: -30, expected: {value: -24, bonus: 'heatproduction'}},
    {boardName: THARSIS, parameter: 'temperature', value: -24, expected: {value: -20, bonus: 'heatproduction'}},
    {boardName: THARSIS, parameter: 'temperature', value: -14, expected: {value: 0, bonus: 'ocean'}},
    {boardName: THARSIS, parameter: 'temperature', value: 0, expected: undefined},
    {boardName: THARSIS, parameter: 'oxygen', value: 7, expected: {value: 8, bonus: 'temperature'}},
    {boardName: THARSIS, parameter: 'oxygen', value: 8, expected: undefined},
    {boardName: THARSIS, parameter: 'venus', value: 0, expected: {value: 8, bonus: 'drawcard'}},
    {boardName: THARSIS, parameter: 'venus', value: 8, expected: {value: 16, bonus: 'tr'}},
    {boardName: THARSIS, parameter: 'venus', value: 16, expected: undefined},
    {boardName: AMAZONIS_PLANITIA, parameter: 'temperature', value: -14, expected: {value: -12, bonus: 'plant'}},
    {boardName: AMAZONIS_PLANITIA, parameter: 'oxygen', value: 5, expected: {value: 7, bonus: 'drawcard'}},
    {boardName: AMAZONIS_PLANITIA, parameter: 'oxygen', value: 8, expected: {value: 11, bonus: 'temperature'}},
    {boardName: AMAZONIS_PLANITIA, parameter: 'venus', value: 8, expected: {value: 16, bonus: 'colony'}},
    {boardName: AMAZONIS_PLANITIA, parameter: 'venus', value: 16, expected: {value: 22, bonus: 'tr'}},
  ] as const) {
    it('next ' + JSON.stringify(run), () => {
      expect(ParameterBonuses.next(run.boardName, run.parameter, run.value)).deep.eq(run.expected);
    });
  }

  for (const run of [
    {value: 8, expected: {value: 16, bonus: 'tr'}},
    {value: 16, expected: {value: 18, bonus: 'standardresource'}},
    {value: 28, expected: {value: 30, bonus: 'standardandanyresource'}},
    {value: 30, expected: undefined},
  ] as const) {
    it('next on the alternative Venus board ' + JSON.stringify(run), () => {
      expect(ParameterBonuses.next(THARSIS, 'venus', run.value, /* altVenusBoard= */ true)).deep.eq(run.expected);
    });
  }
});
