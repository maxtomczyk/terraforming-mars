import {getPreferences} from '@/client/utils/PreferencesManager';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {SpectatorModel} from '@/common/models/SpectatorModel';
import {Phase} from '@/common/Phase';

/** The rules that decide whether a player or spectator sees the desktop screens or the old view. */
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

  /** True when a spectator sees the desktop game screen. Unlike a player, they have nothing to choose during setup. */
  public static isSpectatorEligible(spectator: SpectatorModel): boolean {
    return getPreferences().desktop_ui && spectator.game.phase !== Phase.END;
  }

  /** True when the player asked for the desktop game screen, and still has to start with a corporation. */
  public static isSetup(playerView: PlayerViewModel): boolean {
    return getPreferences().desktop_ui &&
      playerView.thisPlayer.tableau.length === 0 &&
      playerView.game.phase !== Phase.END;
  }
}
