import {getPreferences} from '@/client/utils/PreferencesManager';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {Phase} from '@/common/Phase';

/** The rules that decide whether a player sees the desktop screens or the old view. */
export class DesktopEligibility {
  /**
   * True when the player asked for the desktop game screen and it supports the current state of the game.
   *
   * Every player count, expansion and board is supported. Finished games stay on the old view, and setup has its own screen.
   */
  public static isEligible(playerView: PlayerViewModel): boolean {
    return getPreferences().desktop_ui &&
      playerView.thisPlayer.tableau.length > 0 &&
      playerView.game.phase !== Phase.END;
  }

  /** True when the player asked for the desktop game screen, and still has to start with a corporation. */
  public static isSetup(playerView: PlayerViewModel): boolean {
    return getPreferences().desktop_ui &&
      playerView.thisPlayer.tableau.length === 0 &&
      playerView.game.phase !== Phase.END;
  }
}
