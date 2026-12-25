import {ViewModel} from '@/common/models/PlayerModel';
import {SpectatorModel} from '@/common/models/SpectatorModel';

/** The same recorded game as the server sends it to a spectator: without anything that belongs to one player. */
export function toSpectator(fixture: unknown): SpectatorModel {
  const {game, players} = structuredClone(fixture) as ViewModel;
  return {game, players, id: 's-spectator-id', color: 'neutral', thisPlayer: undefined};
}
