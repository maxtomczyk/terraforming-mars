import {ActionMenu} from '@/client/components/desktop/ActionMenu';
import {DesktopView} from '@/client/components/desktop/DesktopView';
import {ActionLabeler} from '@/client/components/overview/ActionLabeler';
import {PublicPlayerModel} from '@/common/models/PlayerModel';

/** Explains why this player can't take an action now. */
export class ActionBlocker {
  /** The reason, in English. `undefined` while the action menu is open. */
  public static reason(playerView: DesktopView): string | undefined {
    const {waitingFor} = playerView;
    if (ActionMenu.from(waitingFor) !== undefined) {
      return undefined;
    }
    if (waitingFor !== undefined && !waitingFor.optional) {
      return waitingFor.type === 'space' ? 'Choose a space on the map first' : 'Make the current decision first';
    }
    return ActionBlocker.activeRival(playerView) === undefined ? 'Waiting for other players' : 'Not your turn';
  }

  /** The rival whose turn it is. `undefined` during this player's own turn and when everyone acts at once. */
  public static activeRival(playerView: DesktopView): PublicPlayerModel | undefined {
    const active = playerView.players.find((player) => ActionLabeler.label(player, playerView) === 'active');
    return active?.color === playerView.thisPlayer?.color ? undefined : active;
  }
}
