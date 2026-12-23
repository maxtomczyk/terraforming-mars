import {getPreferences} from '@/client/utils/PreferencesManager';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {Phase} from '@/common/Phase';

/** The rule that decides whether a player sees the desktop game screen or the old view. */
export class DesktopEligibility {
  /**
   * True when the player asked for the desktop game screen and it supports the current state of the game.
   *
   * Every player count, expansion and board is supported. Setup and finished games stay on the old view.
   */
  public static isEligible(playerView: PlayerViewModel): boolean {
    return getPreferences().desktop_ui &&
      playerView.thisPlayer.tableau.length > 0 &&
      playerView.game.phase !== Phase.END;
  }
}
