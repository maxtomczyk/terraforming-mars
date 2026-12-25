import {expect} from 'chai';
import {PlaceNames} from '@/client/components/desktop/PlaceNames';
import {BoardName} from '@/common/boards/BoardName';
import {Server} from '@/server/models/ServerModel';
import {testGame} from '../TestingUtils';

/** Places that the server doesn't mark in any way. */
const UNMARKED: Partial<Record<BoardName, ReadonlyArray<string>>> = {
  [BoardName.VASTITAS_BOREALIS]: ['D8', 'J1'],
  [BoardName.TERRA_CIMMERIA]: ['C3'],
};

/**
 * Checks that the desktop screen names the volcanic spaces of every board, and Noctis City.
 *
 * When a test fails because a board changed, update `PlaceNames` to match.
 */
describe('PlaceNames contract', () => {
  for (const boardName of Object.values(BoardName)) {
    it(boardName, () => {
      const [/* game */, player] = testGame(2, {boardName});
      const {spaces} = Server.getPlayerModel(player).game;
      const marked = spaces.filter((space) => space.highlight !== undefined).map((space) => space.a9);

      expect(PlaceNames.labels(boardName)).to.have.members([...marked, ...UNMARKED[boardName] ?? []]);
    });
  }
});
