import {expect} from 'chai';
import {ParameterBonuses} from '@/client/components/desktop/ParameterBonuses';
import {BoardName} from '@/common/boards/BoardName';
import {getGlobalParameterTracks} from '@/server/boards/GlobalParameterTracks';

/**
 * Checks that the desktop screen shows the global-parameter bonuses the server really grants.
 *
 * When a test fails because the server's table changed, update `ParameterBonuses` to match.
 */
describe('ParameterBonuses contract', () => {
  for (const boardName of Object.values(BoardName)) {
    it(boardName, () => {
      expect(ParameterBonuses.forBoard(boardName)).deep.eq(getGlobalParameterTracks(boardName));
    });
  }
});
