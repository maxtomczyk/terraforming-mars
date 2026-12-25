import {getGlobalParameterMaximums} from '@/common/boards/GlobalParameterMaximums';
import * as constants from '@/common/constants';
import {GameModel} from '@/common/models/GameModel';

/** How green Mars looks on the desktop map. */
export class Greening {
  /**
   * Calculates how far Mars is terraformed, from 0 (untouched) to 1 (every parameter is at the maximum of the board).
   *
   * Temperature, oxygen and oceans count for a third each. Venus does not count.
   */
  public static forGame(game: GameModel): number {
    const maximums = getGlobalParameterMaximums(game.gameOptions.boardName);
    const temperature = Greening.progress(game.temperature, constants.MIN_TEMPERATURE, maximums.temperature);
    const oxygen = Greening.progress(game.oxygenLevel, constants.MIN_OXYGEN_LEVEL, maximums.oxygen);
    const oceans = Greening.progress(game.oceans, 0, maximums.oceans);
    return (temperature + oxygen + oceans) / 3;
  }

  /** The part of the way from `minimum` to `maximum`, never outside 0 to 1. */
  private static progress(value: number, minimum: number, maximum: number): number {
    return Math.min(1, Math.max(0, (value - minimum) / (maximum - minimum)));
  }
}
