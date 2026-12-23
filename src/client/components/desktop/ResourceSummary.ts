import {$t} from '@/client/directives/i18n';
import {getPreferences} from '@/client/utils/PreferencesManager';
import {CardName} from '@/common/cards/CardName';
import {DEFAULT_STEEL_VALUE, DEFAULT_TITANIUM_VALUE} from '@/common/constants';
import {Protection, PublicPlayerModel} from '@/common/models/PlayerModel';
import {ALL_RESOURCES, Resource} from '@/common/Resource';

/** An image with its meaning, in English. */
type Shield = {icon: string, text: string};

const ICONS: Readonly<Record<Resource, string>> = {
  megacredits: 'assets/resources/megacredit.png',
  steel: 'assets/resources/steel.png',
  titanium: 'assets/resources/titanium.png',
  plants: 'assets/resources/plant.png',
  energy: 'assets/resources/power.png',
  heat: 'assets/resources/heat.png',
};

const NAMES: Readonly<Record<Exclude<Resource, 'megacredits'>, string>> = {
  steel: 'Steel',
  titanium: 'Titanium',
  plants: 'Plants',
  energy: 'Energy',
  heat: 'Heat',
};

const PRODUCTION_FIELDS = {
  megacredits: 'megacreditProduction',
  steel: 'steelProduction',
  titanium: 'titaniumProduction',
  plants: 'plantProduction',
  energy: 'energyProduction',
  heat: 'heatProduction',
} as const satisfies Record<Resource, keyof PublicPlayerModel>;

const SHIELDS: Readonly<Record<Protection, Shield | undefined>> = {
  off: undefined,
  on: {icon: 'assets/misc/shield-icon.png', text: 'Protected resources'},
  half: {icon: 'assets/misc/half-shield-icon.png', text: 'Half protected resources'},
};

const PRODUCTION_SHIELD: Shield = {icon: 'assets/misc/shield-icon.png', text: 'Protected production'};

/** What a player has of one standard resource. */
export class ResourceSummary {
  private constructor(private readonly player: PublicPlayerModel, public readonly type: Resource) {}

  /** One summary for every standard resource, in the usual order. */
  public static all(player: PublicPlayerModel): ReadonlyArray<ResourceSummary> {
    return ALL_RESOURCES.map((type) => new ResourceSummary(player, type));
  }

  public get icon(): string {
    return ICONS[this.type];
  }

  /** The name, translated. The currency has the same symbol in every language. */
  public get name(): string {
    return this.type === Resource.MEGACREDITS ? 'M€' : $t(NAMES[this.type]);
  }

  public get amount(): number {
    return this.player[this.type];
  }

  /** The production with a plus sign, or with a minus sign instead of a hyphen. */
  public get production(): string {
    const production = this.player[PRODUCTION_FIELDS[this.type]];
    return production > 0 ? `+${production}` : String(production).replace('-', '−');
  }

  /** `undefined` when other players can take the resource. */
  public get shield(): Shield | undefined {
    return SHIELDS[this.player.protectedResources[this.type]];
  }

  /** `undefined` when other players can decrease the production. */
  public get productionShield(): Shield | undefined {
    return this.player.protectedProduction[this.type] === 'on' ? PRODUCTION_SHIELD : undefined;
  }

  /** What one of the resource pays for, in M€. `undefined` when that isn't worth showing. Same rules as `PlayerResource`. */
  public get value(): number | undefined {
    const {steelValue, titaniumValue, tableau} = this.player;
    const learnerMode = getPreferences().learner_mode;
    switch (this.type) {
    case Resource.STEEL: return learnerMode || steelValue > DEFAULT_STEEL_VALUE ? steelValue : undefined;
    case Resource.TITANIUM: return learnerMode || titaniumValue > DEFAULT_TITANIUM_VALUE ? titaniumValue : undefined;
    case Resource.HEAT: return tableau.some((card) => card.name === CardName.HELION) ? 1 : undefined;
    default: return undefined;
    }
  }
}
