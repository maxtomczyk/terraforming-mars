import {expect} from 'chai';
import {ActionKind, ActionMenu} from '@/client/components/desktop/ActionMenu';
import {CardName} from '@/common/cards/CardName';
import {PartyName} from '@/common/turmoil/PartyName';
import {Karen} from '@/server/cards/ceos/Karen';
import {MicroMills} from '@/server/cards/base/MicroMills';
import {SearchForLife} from '@/server/cards/base/SearchForLife';
import {Incite} from '@/server/cards/community/Incite';
import {Luna} from '@/server/colonies/Luna';
import {IGame} from '@/server/IGame';
import {Server} from '@/server/models/ServerModel';
import {PlayerInput} from '@/server/PlayerInput';
import {Turmoil} from '@/server/turmoil/Turmoil';
import {setRulingParty, testGame} from '../TestingUtils';
import {TestPlayer} from '../TestPlayer';

type Run = {
  title: string;
  /** Puts the game in a state where the server offers the action. */
  setup?: () => void;
  expected: {kind: Exclude<ActionKind, 'other'>, cost?: number};
};

/**
 * Checks that the desktop screen recognizes the action menu the server really builds.
 *
 * The screen matches options by their English title. When a test fails because a title changed on the
 * server, update `ActionMenu` to match, or the action loses its button.
 */
describe('ActionMenu contract', () => {
  let game: IGame;
  let player: TestPlayer;
  let turmoil: Turmoil;

  beforeEach(() => {
    [game, player] = testGame(2, {expansions: {turmoil: true, colonies: true, ceo: true}, undoOption: true});
    turmoil = Turmoil.getTurmoil(game);
    // A policy without an action, so that only the tests that need one see it.
    setRulingParty(game, PartyName.GREENS);
  });

  function read(input: PlayerInput | undefined): ActionMenu {
    const menu = ActionMenu.from(Server.getWaitingFor(player, input));
    if (menu === undefined) {
      throw new Error('The action menu is not recognized');
    }
    return menu;
  }

  const runs: ReadonlyArray<Run> = [
    {
      title: 'claim a milestone',
      setup: () => {
        player.setTerraformRating(35);
        player.megaCredits = 8;
      },
      expected: {kind: 'claimMilestone'},
    },
    {
      title: 'fund an award',
      setup: () => player.megaCredits = 8,
      expected: {kind: 'fundAward', cost: 8},
    },
    {
      title: 'convert plants',
      setup: () => player.plants = 8,
      expected: {kind: 'convertPlants'},
    },
    {
      title: 'convert heat',
      setup: () => player.heat = 8,
      expected: {kind: 'convertHeat'},
    },
    {
      title: 'convert heat under the Kelvinists policy',
      setup: () => {
        setRulingParty(game, PartyName.KELVINISTS, 'kp03');
        player.heat = 6;
      },
      expected: {kind: 'convertHeat'},
    },
    {
      title: 'use the ruling policy',
      setup: () => {
        setRulingParty(game, PartyName.KELVINISTS, 'kp01');
        player.megaCredits = 10;
      },
      expected: {kind: 'partyAction'},
    },
    {
      title: 'use a played card',
      setup: () => {
        player.playedCards.push(new SearchForLife());
        player.megaCredits = 1;
      },
      expected: {kind: 'cardAction'},
    },
    {
      title: 'play a card',
      setup: () => {
        player.cardsInHand.push(new MicroMills());
        player.megaCredits = 3;
      },
      expected: {kind: 'playCard'},
    },
    {
      title: 'standard projects',
      expected: {kind: 'standardProject'},
    },
    {
      title: 'sell patents',
      setup: () => player.cardsInHand.push(new MicroMills()),
      expected: {kind: 'sellPatents'},
    },
    {
      title: 'trade',
      setup: () => {
        game.colonies = [new Luna()];
        player.energy = 3;
      },
      expected: {kind: 'trade'},
    },
    {
      title: 'send a delegate from the lobby',
      expected: {kind: 'sendDelegate', cost: 0},
    },
    {
      title: 'send a delegate with Incite',
      setup: () => {
        turmoil.usedFreeDelegateAction.add(player);
        player.playedCards.push(new Incite());
        player.megaCredits = 3;
      },
      expected: {kind: 'sendDelegate', cost: 3},
    },
    {
      title: 'send a delegate from the reserve',
      setup: () => {
        turmoil.usedFreeDelegateAction.add(player);
        player.megaCredits = 5;
      },
      expected: {kind: 'sendDelegate', cost: 5},
    },
    {
      title: 'end turn',
      setup: () => player.actionsTakenThisRound = 1,
      expected: {kind: 'endTurn'},
    },
    {
      title: 'undo',
      setup: () => player.actionsTakenThisRound = 1,
      expected: {kind: 'undo'},
    },
    {
      title: 'pass',
      expected: {kind: 'pass'},
    },
  ];

  for (const run of runs) {
    it(`recognizes: ${run.title}`, () => {
      run.setup?.();

      const menu = read(player.getActions());

      expect(menu.get(run.expected.kind), run.expected.kind).is.not.undefined;
      expect(menu.get(run.expected.kind)?.cost).eq(run.expected.cost);
      expect(menu.others.map((entry) => entry.input.title)).is.empty;
    });
  }

  it('leaves only the CEO action without a dedicated control', () => {
    player.playedCards.push(new Karen());

    const [entry, ...rest] = read(player.getActions()).others;

    expect(rest).is.empty;
    expect(entry.input).deep.include({type: 'card', title: 'Use CEO once per game action'});
    expect(entry.input).has.nested.property('cards[0].name', CardName.KAREN);
  });

  it('names milestones and awards as the game model does', () => {
    player.setTerraformRating(35);
    player.megaCredits = 8;

    const menu = read(player.getActions());

    const {milestones, awards} = Server.getPlayerModel(player).game;
    const titles = (kind: 'claimMilestone' | 'fundAward') => menu.get(kind)?.input.options.map((option) => option.title);
    const claimable = milestones.filter(({scores}) => scores.some((score) => score.color === player.color && score.claimable));
    expect(claimable).is.not.empty;
    expect(titles('claimMilestone')).deep.eq(claimable.map((milestone) => milestone.name));
    expect(titles('fundAward')).deep.eq(awards.map((award) => award.name));
  });

  it('builds a response the server accepts', () => {
    player.takeAction();
    const entry = read(player.getWaitingFor()).get('pass');
    if (entry === undefined) {
      throw new Error('Passing is not offered');
    }

    player.process(entry.respond({type: 'option'}));

    expect(game.getPassedPlayers()).deep.eq([player.color]);
  });
});
