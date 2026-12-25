import {expect} from 'chai';
import {BuyPrompt} from '@/client/components/desktop/BuyPrompt';
import {PlayerInputModel} from '@/common/models/PlayerInputModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {Phase} from '@/common/Phase';
import buying from './fixtures/buying.json';

const BUYING = buying as unknown as PlayerViewModel;
const PROMPT = BUYING.waitingFor as PlayerInputModel;

describe('BuyPrompt', () => {
  it('is the recorded prompt', () => {
    expect(BuyPrompt.from(BUYING)).eq(PROMPT);
  });

  for (const run of [
    {name: 'there is no prompt', phase: Phase.RESEARCH, waitingFor: undefined},
    {name: 'a card action offers a card to buy', phase: Phase.ACTION, waitingFor: PROMPT},
    {name: 'cards are for something else', phase: Phase.RESEARCH, waitingFor: {...PROMPT, title: 'Select a card to discard'}},
    {name: 'buying is one of the options', phase: Phase.RESEARCH, waitingFor: {type: 'or', title: 'Select one option', buttonLabel: 'Save', options: [PROMPT]}},
  ]) {
    it('is undefined when ' + run.name, () => {
      const playerView = {...BUYING, game: {...BUYING.game, phase: run.phase}, waitingFor: run.waitingFor as PlayerInputModel | undefined};

      expect(BuyPrompt.from(playerView)).is.undefined;
    });
  }
});
