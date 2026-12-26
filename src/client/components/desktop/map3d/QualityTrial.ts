/** `low` has no shadows and halos, and fewer pixels. */
export type Quality = 'high' | 'low';

/** The first frames also prepare the graphics card, which says nothing about later ones. */
const WARM_UP_FRAMES = 10;
const MEASURED_FRAMES = 40;
/** Below about 40 frames per second, in ms. */
const SLOW_FRAME = 25;

/** Finds out from the first frames whether the device can draw the 3D map in high quality. */
export class QualityTrial {
  private readonly times: Array<number> = [];
  private seen = 0;

  /** True until the result is certain. The slower the frames, the fewer it takes. */
  public get isRunning(): boolean {
    const slowFrames = this.times.filter((time) => time > SLOW_FRAME).length;
    return this.times.length < MEASURED_FRAMES && slowFrames <= MEASURED_FRAMES / 2;
  }

  /** Counts a frame that started `elapsed` ms after the one before. A pause, such as in a hidden tab, does no harm. */
  public add(elapsed: number): void {
    this.seen++;
    if (this.isRunning && this.seen > WARM_UP_FRAMES) {
      this.times.push(elapsed);
    }
  }

  /** The quality that suits the device. `high` while the trial runs. */
  public get quality(): Quality {
    return !this.isRunning && this.medianTime > SLOW_FRAME ? 'low' : 'high';
  }

  /** In ms. `NaN` before the first measured frame. */
  public get medianTime(): number {
    return this.times.toSorted((a, b) => a - b)[Math.floor(this.times.length / 2)] ?? NaN;
  }
}
