import {DesktopView} from '@/client/components/desktop/DesktopView';
import {MAX_MILESTONES} from '@/common/constants';
import {AwardName} from '@/common/ma/AwardName';
import {MilestoneName} from '@/common/ma/MilestoneName';
import {ClaimedMilestoneModel} from '@/common/models/ClaimedMilestoneModel';
import {GameModel} from '@/common/models/GameModel';

/** Describes milestones and awards for the panels that show them. */
export class GoalSummary {
  /** The image, which includes the requirement. */
  public static image(name: MilestoneName | AwardName, game: GameModel): string {
    // Turmoil lowers the requirement of this one.
    const image = name === 'Terraformer' && game.turmoil !== undefined ? 'terraformer26' : name;
    return `assets/ma/${image.replaceAll(' ', '-').replaceAll('.', '').toLowerCase()}.png`;
  }

  /** The name to show, in English. Some names have a number that sets them apart from another milestone. */
  public static milestoneTitle(name: MilestoneName): string {
    return name.replace(/[0-9]+$/, '');
  }

  /** The milestones that this player may still claim and meets the requirement of, whether or not they can pay. None for a spectator. */
  public static claimable({game, thisPlayer}: DesktopView): ReadonlyArray<ClaimedMilestoneModel> {
    const free = game.milestones.filter(({playerName}) => playerName === undefined);
    if (game.milestones.length - free.length >= MAX_MILESTONES) {
      return [];
    }
    return free.filter(({scores}) => scores.some(({color, claimable}) => claimable && color === thisPlayer?.color));
  }
}
