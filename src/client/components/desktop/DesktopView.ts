import {PlayerViewModel, ViewModel} from '@/common/models/PlayerModel';

/**
 * The game as a player or a spectator sees it.
 *
 * A spectator has no `thisPlayer` and is never asked for anything. The components then leave out what a player can do.
 */
export type DesktopView = ViewModel & Partial<Pick<PlayerViewModel, 'waitingFor' | 'requestId'>>;

/** False for a spectator. */
export function isPlayerView(view: DesktopView): view is PlayerViewModel {
  return view.thisPlayer !== undefined;
}
