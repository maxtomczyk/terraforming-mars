import {expect} from 'chai';
import {BoardLayout} from '@/client/components/desktop/BoardLayout';
import {BoardName} from '@/common/boards/BoardName';
import {SpaceType} from '@/common/boards/SpaceType';
import {Server} from '@/server/models/ServerModel';
import {testGame} from '../TestingUtils';

/** Neighbouring hexes are 69.3 units apart. The next nearest are 120. */
const NEIGHBOUR_DISTANCE = 80;

/**
 * Checks that the desktop screen places the spaces of every board where the server has them.
 *
 * When a test fails because a board has new coordinate labels, update `BoardLayout` to match.
 */
describe('BoardLayout contract', () => {
  for (const boardName of Object.values(BoardName)) {
    it(boardName, () => {
      const [game, player] = testGame(2, {boardName});
      const {spaces} = Server.getPlayerModel(player).game;
      const {fields, offBoard} = new BoardLayout(spaces);

      expect(fields).has.length(boardName === BoardName.AMAZONIS_PLANITIA ? 91 : 61);
      expect([...fields.map((field) => field.space), ...offBoard]).to.have.members(spaces);
      expect(offBoard).deep.eq(spaces.filter((space) => space.spaceType === SpaceType.COLONY));

      for (const field of fields) {
        const neighbours = fields.filter((other) =>
          other !== field && Math.hypot(other.x - field.x, other.y - field.y) < NEIGHBOUR_DISTANCE);
        const adjacent = game.board.getAdjacentSpaces(game.board.getSpaceOrThrow(field.space.id));
        expect(neighbours.map((other) => other.space.id), field.space.a9).to.have.members(adjacent.map((space) => space.id));
      }
    });
  }
});
