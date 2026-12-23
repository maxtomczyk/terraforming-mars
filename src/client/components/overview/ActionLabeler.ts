import {ActionLabel} from '@/client/components/overview/ActionLabel';
import {PublicPlayerModel, ViewModel} from '@/common/models/PlayerModel';
import {Phase} from '@/common/Phase';

const SHOW_NEXT_LABEL_MIN = 2;

/** Labels players with what they are doing now. */
export class ActionLabeler {
  /** Returns the label of `player`, who must be one of the players in `view`. */
  public static label(player: PublicPlayerModel, view: Pick<ViewModel, 'game' | 'players'>): ActionLabel {
    const {game, players} = view;
    if (game.phase === Phase.DRAFTING) {
      return player.needsToDraft ? 'drafting' : 'none';
    } else if (game.phase === Phase.RESEARCH) {
      return player.needsToResearch ? 'researching' : 'none';
    } else if (game.phase === Phase.SOLAR) {
      // World Government Advisor and Terra briefly enter the Solar phase during the active player's turn.
      // Otherwise this is World Government Terraforming, where activePlayer is stale and the running
      // timer shows who is deciding.
      const activePlayerIsDeciding = players.some((p) => p.isActive && p.timer.running);
      if (!activePlayerIsDeciding) {
        return player.timer.running ? 'active' : 'none';
      }
    }
    if (game.passedPlayers.includes(player.color)) {
      return 'passed';
    }
    if (player.isActive) {
      return 'active';
    }

    const notPassedPlayers = players.filter((p) => !game.passedPlayers.includes(p.color));
    const index = notPassedPlayers.findIndex((p) => p.color === player.color);
    if (index === -1) {
      return 'none';
    }
    const previousIndex = index === 0 ? notPassedPlayers.length - 1 : index - 1;
    if (notPassedPlayers[previousIndex].isActive && players.length > SHOW_NEXT_LABEL_MIN) {
      return 'next';
    }
    return 'none';
  }
}
