import {TerraformingLook} from '@/client/components/desktop/TerraformingLook';

/** A color as red, green and blue, each from 0 to 1. */
export type Rgb = readonly [number, number, number];

/** Light, air and color grading of the 3D map. */
export type Mood = {
  sun: Rgb;
  sunIntensity: number;
  /** Light from above, which fills the shadows. */
  sky: Rgb;
  /** Light that the ground reflects. */
  ground: Rgb;
  skyIntensity: number;
  /** Color of the air at the edge of the planet. */
  air: Rgb;
  /** From 0 to 1, like the variables of `TerraformingLook`. */
  airStrength: number;
  dust: number;
  clouds: number;
  /** Factor for every color of the finished picture. */
  tint: Rgb;
  /** 1 leaves the colors as they are. */
  saturation: number;
  /** 1 leaves the contrast as it is. */
  contrast: number;
  /** How strong windows and lava glow. */
  glow: number;
};

type LightAndGrade = Omit<Mood, 'airStrength' | 'dust' | 'clouds'>;

/** In ascending order, at the same levels as the stages of `TerraformingLook`. */
const STAGES: ReadonlyArray<{level: number, mood: LightAndGrade}> = [
  // Barren: a low orange sun, and dark red shadows.
  {level: 0, mood: {
    sun: [1, .74, .52], sunIntensity: 2.7,
    sky: [.72, .42, .36], ground: [.32, .13, .1], skyIntensity: 1.25,
    air: [.93, .5, .32],
    tint: [1.05, .97, .92], saturation: .92, contrast: 1.06, glow: 1,
  }},
  // Thin air: softer orange.
  {level: .3, mood: {
    sun: [1, .83, .66], sunIntensity: 2.8,
    sky: [.7, .55, .53], ground: [.34, .19, .14], skyIntensity: 1.4,
    air: [.74, .64, .62],
    tint: [1.03, .99, .96], saturation: .98, contrast: 1.05, glow: .85,
  }},
  // Temperate: a neutral sun, and shadows that turn blue.
  {level: .6, mood: {
    sun: [1, .93, .83], sunIntensity: 2.9,
    sky: [.6, .7, .84], ground: [.3, .27, .2], skyIntensity: 1.55,
    air: [.5, .77, .95],
    tint: [1, 1, 1], saturation: 1.06, contrast: 1.04, glow: .65,
  }},
  // Terraformed: bright daylight.
  {level: 1, mood: {
    sun: [1, .98, .92], sunIntensity: 3.1,
    sky: [.6, .8, 1], ground: [.26, .34, .24], skyIntensity: 1.7,
    air: [.56, .85, 1],
    tint: [.98, 1.01, 1.03], saturation: 1.12, contrast: 1.03, glow: .5,
  }},
];

/** The mood of the 3D map while Mars is terraformed. */
export class MapMood {
  /**
   * The mood at `level`, which is from 0 to 1, like the result of `Greening.forGame`.
   *
   * Between two stages, everything changes evenly, so each step in the game shows.
   */
  public static at(level: number): Mood {
    const next = Math.max(1, STAGES.findIndex((stage) => level <= stage.level));
    const [from, to] = [STAGES[next - 1], STAGES[next]];
    const part = (level - from.level) / (to.level - from.level);
    const number = (a: number, b: number) => a + part * (b - a);
    const color = (a: Rgb, b: Rgb): Rgb => [number(a[0], b[0]), number(a[1], b[1]), number(a[2], b[2])];
    const look = TerraformingLook.at(level);
    return {
      sun: color(from.mood.sun, to.mood.sun),
      sunIntensity: number(from.mood.sunIntensity, to.mood.sunIntensity),
      sky: color(from.mood.sky, to.mood.sky),
      ground: color(from.mood.ground, to.mood.ground),
      skyIntensity: number(from.mood.skyIntensity, to.mood.skyIntensity),
      air: color(from.mood.air, to.mood.air),
      airStrength: look['--air'],
      dust: look['--dust'],
      clouds: look['--clouds'],
      tint: color(from.mood.tint, to.mood.tint),
      saturation: number(from.mood.saturation, to.mood.saturation),
      contrast: number(from.mood.contrast, to.mood.contrast),
      glow: number(from.mood.glow, to.mood.glow),
    };
  }
}
