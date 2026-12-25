import {ParameterProgress} from '@/client/components/desktop/ParameterProgress';
import {PluralText} from '@/client/components/desktop/PluralText';
import {$t, translateTextWithParams} from '@/client/directives/i18n';
import {AresData, HAZARD_CONSTRAINTS, HazardData} from '@/common/ares/AresData';

type Hazard = {
  label: string,
  /** Formats the threshold with its unit. */
  format: (threshold: number) => string,
};

const HAZARDS: Readonly<Record<keyof HazardData, Hazard>> = {
  erosionOceanCount: {
    label: 'Reveal erosions at:',
    format: (threshold) => PluralText.AT_OCEANS.format(threshold),
  },
  removeDustStormsOceanCount: {
    label: 'Remove dust storms at:',
    format: (threshold) => PluralText.AT_OCEANS.format(threshold),
  },
  severeErosionTemperature: {
    label: 'Amplify erosions at:',
    format: (threshold) => `${ParameterProgress.formatNumber(threshold)}°C`,
  },
  severeDustStormOxygen: {
    label: 'Amplify dust storms at:',
    format: (threshold) => translateTextWithParams('${0}% oxygen', [String(threshold)]),
  },
};

/** The changes to the Ares hazards that global parameters trigger. */
export class AresHazards {
  private constructor() {}

  /**
   * Describes each change still to come, and when it comes. The texts are in the player's language.
   *
   * Each change comes once, so those that already came are left out. A game without Ares has none.
   */
  public static describe(aresData: AresData | undefined): ReadonlyArray<string> {
    if (aresData === undefined) {
      return [];
    }
    return HAZARD_CONSTRAINTS
      .filter((key) => aresData.hazardData[key].available)
      .map((key) => `${$t(HAZARDS[key].label)} ${HAZARDS[key].format(aresData.hazardData[key].threshold)}`);
  }
}
