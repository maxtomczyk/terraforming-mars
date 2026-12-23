import * as constants from '@/common/constants';
import {BoardName} from '@/common/boards/BoardName';

/** The kind of bonus a player gains when a global parameter reaches a threshold. */
export type ParameterBonusType =
  'heatproduction' |
  'ocean' |
  'temperature' |
  'plant' |
  'drawcard' |
  'colony' |
  'tr' |
  'standardresource' |
  'standardandanyresource';

/** A bonus on a global-parameter track, and the parameter value that grants it. */
export type ParameterBonus = {
  value: number;
  bonus: ParameterBonusType;
};

/** The bonuses along a map's temperature, oxygen and Venus tracks, each in ascending order of value. */
export type ParameterBonusTracks = {
  temperature: ReadonlyArray<ParameterBonus>;
  oxygen: ReadonlyArray<ParameterBonus>;
  venus: ReadonlyArray<ParameterBonus>;
};

const STANDARD: ParameterBonusTracks = {
  temperature: [
    {value: constants.TEMPERATURE_BONUS_FOR_HEAT_1, bonus: 'heatproduction'},
    {value: constants.TEMPERATURE_BONUS_FOR_HEAT_2, bonus: 'heatproduction'},
    {value: constants.TEMPERATURE_FOR_OCEAN_BONUS, bonus: 'ocean'},
  ],
  oxygen: [
    {value: constants.OXYGEN_LEVEL_FOR_TEMPERATURE_BONUS, bonus: 'temperature'},
  ],
  venus: [
    {value: constants.VENUS_LEVEL_FOR_CARD_BONUS, bonus: 'drawcard'},
    {value: constants.VENUS_LEVEL_FOR_TR_BONUS, bonus: 'tr'},
  ],
};

const AMAZONIS_PLANITIA: ParameterBonusTracks = {
  temperature: [
    {value: constants.TEMPERATURE_BONUS_FOR_HEAT_1, bonus: 'heatproduction'},
    {value: constants.TEMPERATURE_BONUS_FOR_HEAT_2, bonus: 'heatproduction'},
    {value: constants.TEMPERATURE_BONUS_FOR_PLANT, bonus: 'plant'},
    {value: constants.TEMPERATURE_FOR_OCEAN_BONUS, bonus: 'ocean'},
  ],
  oxygen: [
    {value: constants.OXYGEN_LEVEL_FOR_AMAZONIS_CARD_BONUS, bonus: 'drawcard'},
    {value: constants.OXYGEN_LEVEL_FOR_AMAZONIS_TEMPERATURE_BONUS, bonus: 'temperature'},
  ],
  venus: [
    {value: constants.VENUS_LEVEL_FOR_CARD_BONUS, bonus: 'drawcard'},
    {value: constants.VENUS_LEVEL_FOR_AMAZONIS_COLONY_BONUS, bonus: 'colony'},
    {value: constants.VENUS_LEVEL_FOR_AMAZONIS_TR_BONUS, bonus: 'tr'},
  ],
};

/** The Venus track of the alternative Venus board, which can't be combined with Amazonis Planitia. */
const ALTERNATIVE_VENUS: ReadonlyArray<ParameterBonus> = [
  ...STANDARD.venus,
  {value: 18, bonus: 'standardresource'},
  {value: 20, bonus: 'standardresource'},
  {value: 22, bonus: 'standardresource'},
  {value: 24, bonus: 'standardresource'},
  {value: 26, bonus: 'standardresource'},
  {value: 28, bonus: 'standardresource'},
  {value: constants.MAX_VENUS_SCALE, bonus: 'standardandanyresource'},
];

/**
 * The global-parameter bonuses of each board, for display.
 *
 * This is a copy of the server's `GlobalParameterTracks`, which the client cannot import. The contract spec
 * fails when the two differ. The server's table doesn't have the extra bonuses of the alternative Venus board,
 * so nothing checks those.
 */
export class ParameterBonuses {
  /** Every bonus on the tracks of `boardName`, whether or not it has been reached. */
  public static forBoard(boardName: BoardName, altVenusBoard: boolean = false): ParameterBonusTracks {
    const tracks = boardName === BoardName.AMAZONIS_PLANITIA ? AMAZONIS_PLANITIA : STANDARD;
    return altVenusBoard ? {...tracks, venus: ALTERNATIVE_VENUS} : tracks;
  }

  /** The first bonus above `value` on the `parameter` track, or `undefined` when none is left. */
  public static next(
    boardName: BoardName,
    parameter: keyof ParameterBonusTracks,
    value: number,
    altVenusBoard: boolean = false): ParameterBonus | undefined {
    return ParameterBonuses.forBoard(boardName, altVenusBoard)[parameter].find((bonus) => bonus.value > value);
  }
}
