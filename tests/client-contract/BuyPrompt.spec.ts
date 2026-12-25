import {expect} from 'chai';
import {BuyPrompt} from '@/client/components/desktop/BuyPrompt';
import {Server} from '@/server/models/ServerModel';
import {testGame} from '../TestingUtils';

/**
 * Checks that the desktop screen recognizes the prompt to buy cards that the server really builds.
 *
 * When a test fails because a title changed on the server, update `BuyPrompt` to match, or the window does not open.
 */
describe('BuyPrompt contract', () => {
  for (const run of [
    {name: 'all cards', megaCredits: 12, corruption: 0, expected: 4},
    {name: 'some cards', megaCredits: 8, corruption: 0, expected: 2},
    {name: 'no cards', megaCredits: 2, corruption: 0, expected: 0},
    {name: 'or spend corruption', megaCredits: 12, corruption: 1, expected: undefined},
  ] as const) {
    it('recognizes the prompt: ' + run.name, () => {
      const [game, player] = testGame(2, {expansions: {underworld: true}});
      player.megaCredits = run.megaCredits;
      player.underworldData.corruption = run.corruption;

      game.gotoResearchPhase();

      const playerView = Server.getPlayerModel(player);
      expect(playerView.waitingFor).is.not.undefined;
      expect(BuyPrompt.from(playerView)?.max).eq(run.expected);
    });
  }
});
