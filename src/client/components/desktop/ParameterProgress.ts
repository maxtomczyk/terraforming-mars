import {ParameterBonus, ParameterBonuses, ParameterBonusTracks, ParameterBonusType} from '@/client/components/desktop/ParameterBonuses';
import {$t, translateTextWithParams} from '@/client/directives/i18n';
import {getGlobalParameterMaximums, GlobalParameterMaximums} from '@/common/boards/GlobalParameterMaximums';
import * as constants from '@/common/constants';
import {GameModel} from '@/common/models/GameModel';

type Parameter = keyof GlobalParameterMaximums;

const NAMES: Readonly<Record<Parameter, string>> = {
  temperature: 'Temperature',
  oxygen: 'Oxygen',
  oceans: 'Oceans',
  venus: 'Venus',
};

const ICONS: Readonly<Record<Parameter, string>> = {
  temperature: 'assets/global-parameters/temperature.png',
  oxygen: 'assets/global-parameters/oxygen.png',
  oceans: 'assets/tiles/ocean.png',
  venus: 'assets/global-parameters/venus.png',
};

const BONUSES: Readonly<Record<ParameterBonusType, string>> = {
  heatproduction: '+1 heat production',
  ocean: 'new ocean',
  temperature: 'temperature +2°C',
  plant: '+1 plant production',
  drawcard: '1 card',
  colony: 'new colony',
  tr: '1 TR',
  standardresource: '1 standard resource',
  standardandanyresource: '1 standard resource and 1 resource of any kind',
};

/** A global parameter of a game: how far it is, and its bonuses. The texts are in the player's language. */
export class ParameterProgress {
  private constructor(
    public readonly parameter: Parameter,
    private readonly value: number,
    private readonly maximum: number,
    /** Every bonus on the track, in ascending order of value. */
    public readonly bonuses: ReadonlyArray<ParameterBonus>,
    /** The first bonus not reached yet. `undefined` when no bonus is left. */
    public readonly nextBonus: ParameterBonus | undefined) {
  }

  /** The parameters in play, in display order. */
  public static forGame(game: GameModel): ReadonlyArray<ParameterProgress> {
    const {boardName, altVenusBoard, expansions} = game.gameOptions;
    const maximums = getGlobalParameterMaximums(boardName);
    const tracks = ParameterBonuses.forBoard(boardName, altVenusBoard);
    const withBonuses = (parameter: keyof ParameterBonusTracks, value: number) => new ParameterProgress(
      parameter,
      value,
      maximums[parameter],
      tracks[parameter],
      ParameterBonuses.next(boardName, parameter, value, altVenusBoard));

    const parameters = [
      withBonuses('temperature', game.temperature),
      withBonuses('oxygen', game.oxygenLevel),
      new ParameterProgress('oceans', game.oceans, maximums.oceans, [], undefined),
    ];
    if (expansions.venus) {
      parameters.push(withBonuses('venus', game.venusScaleLevel));
    }
    return parameters;
  }

  public get name(): string {
    return $t(NAMES[this.parameter]);
  }

  public get icon(): string {
    return ICONS[this.parameter];
  }

  /** The current value, with its unit. */
  public get current(): string {
    if (this.parameter === 'oceans') {
      return translateTextWithParams('${0} of ${1}', [String(this.value), String(this.maximum)]);
    }
    return this.format(this.value);
  }

  /** Number of steps from the start of the track to its maximum. */
  public get steps(): number {
    return this.stepsTo(this.maximum);
  }

  /** Number of steps from the start of the track to the current value. */
  public get stepsReached(): number {
    return this.stepsTo(this.value);
  }

  /** Zero-based position of the step that grants the next bonus. `undefined` when no bonus is left. */
  public get nextBonusStep(): number | undefined {
    return this.nextBonus === undefined ? undefined : this.stepsTo(this.nextBonus.value) - 1;
  }

  /** What is left to do on the track, for when no bonus is left. */
  public get remainder(): string {
    if (this.value >= this.maximum) {
      return $t('Maximum reached');
    }
    if (this.parameter === 'oceans') {
      return translateTextWithParams('Left: ${0}', [String(this.maximum - this.value)]);
    }
    return `${$t('Maximum')}: ${this.format(this.maximum)}`;
  }

  public isReached(bonus: ParameterBonus): boolean {
    return bonus.value <= this.value;
  }

  /** Where `bonus` is on the track, and what it grants. */
  public describe(bonus: ParameterBonus): string {
    // The unit isn't in the first parameter, because parameters with letters are looked up in the translations.
    const text = this.parameter === 'temperature' ? 'At ${0}°C: ${1}' : 'At ${0}%: ${1}';
    return translateTextWithParams(text, [ParameterProgress.formatNumber(bonus.value), BONUSES[bonus.bonus]]);
  }

  private format(value: number): string {
    return ParameterProgress.formatNumber(value) + (this.parameter === 'temperature' ? '°C' : '%');
  }

  /** Formats `value` with a minus sign instead of a hyphen. */
  private static formatNumber(value: number): string {
    return String(value).replace('-', '−');
  }

  private stepsTo(value: number): number {
    switch (this.parameter) {
    case 'temperature': return (value - constants.MIN_TEMPERATURE) / 2;
    case 'venus':
      // Above 30%, Venus moves 1% per step.
      return Math.min(value, constants.MAX_VENUS_SCALE) / 2 + Math.max(value - constants.MAX_VENUS_SCALE, 0);
    default: return value;
    }
  }
}
