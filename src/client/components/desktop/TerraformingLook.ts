/** How strong the parts of the look are, from 0 (not there) to 1, as CSS variables. */
export type LookVariables = {
  /** Red dust in the air. */
  '--dust': number;
  /** White clouds. */
  '--clouds': number;
  /** Blue air: the glow around the planet, and the colour of the background. */
  '--air': number;
};

type Stage = {
  /** The terraforming level where the stage looks exactly like this. */
  level: number;
  look: LookVariables;
};

/** In ascending order. The first is at level 0 and the last at level 1. */
const STAGES: ReadonlyArray<Stage> = [
  // Barren: only red dust.
  {level: 0, look: {'--dust': 1, '--clouds': 0, '--air': 0}},
  // Thin air: the dust settles, the first clouds.
  {level: .3, look: {'--dust': .6, '--clouds': .3, '--air': .35}},
  // Temperate: more clouds than dust.
  {level: .6, look: {'--dust': .2, '--clouds': .75, '--air': .75}},
  // Terraformed: clean air.
  {level: 1, look: {'--dust': 0, '--clouds': 1, '--air': 1}},
];

/** How the air on the desktop screen looks while Mars is terraformed. The colour of the ground is up to `MarsGlobe`. */
export class TerraformingLook {
  /**
   * The look at `level`, which is from 0 to 1, like the result of `Greening.forGame`.
   *
   * Between two stages, the look changes evenly, so each step in the game shows.
   */
  public static at(level: number): LookVariables {
    const next = Math.max(1, STAGES.findIndex((stage) => level <= stage.level));
    const [from, to] = [STAGES[next - 1], STAGES[next]];
    const part = (level - from.level) / (to.level - from.level);
    const between = (name: keyof LookVariables) => Number((from.look[name] + part * (to.look[name] - from.look[name])).toFixed(3));
    return {'--dust': between('--dust'), '--clouds': between('--clouds'), '--air': between('--air')};
  }
}
