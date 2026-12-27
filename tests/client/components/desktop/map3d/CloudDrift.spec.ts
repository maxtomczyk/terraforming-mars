import {expect} from 'chai';
import {beforeEach, vi} from 'vitest';
import {CloudDrift} from '@/client/components/desktop/map3d/CloudDrift';

describe('CloudDrift', () => {
  const VIEW = {x: 458, y: 368, scale: 34};
  const HEIGHT = 624;
  /** When the clouds are furthest to the right, in ms. */
  const FURTHEST = 30_000;
  let container: HTMLElement;
  let clouds: CloudDrift;

  beforeEach(() => {
    container = document.createElement('div');
    clouds = new CloudDrift(container);
  });

  /** How far the clouds are to the right of their places, `y` px from the top. */
  function offsetAt(y: number): number {
    const [, , shear, , shift] = clouds.canvas.style.transform.slice('matrix('.length, -1).split(',').map(Number);
    return shear * y + shift;
  }

  for (const run of [
    {time: 0, expected: 0},
    {time: FURTHEST, expected: 20.4},
    {time: 60_000, expected: 0},
    {time: 90_000, expected: -20.4},
    {time: 120_000, expected: 0},
  ]) {
    it(`is ${run.expected} px beside its place after ${run.time} ms`, () => {
      clouds.place(VIEW, VIEW);
      clouds.moveTo(run.time);
      expect(offsetAt(VIEW.y)).is.closeTo(run.expected, .001);
    });
  }

  it('moves less than 2 px per second', () => {
    clouds.place(VIEW, VIEW);
    clouds.moveTo(0);
    const before = offsetAt(HEIGHT);
    clouds.moveTo(1000);
    expect(offsetAt(HEIGHT) - before).is.within(.1, 2);
  });

  it('moves the clouds in the distance less', () => {
    clouds.place(VIEW, VIEW);
    clouds.moveTo(FURTHEST);
    expect(offsetAt(60)).is.within(0, .7 * offsetAt(VIEW.y));
    expect(offsetAt(HEIGHT)).is.greaterThan(offsetAt(VIEW.y));
  });

  it('goes further when the picture is larger', () => {
    clouds.place({...VIEW, scale: 102}, {...VIEW, scale: 102});
    clouds.moveTo(FURTHEST);
    expect(offsetAt(VIEW.y)).is.closeTo(61.2, .001);
  });

  it('is moved and enlarged with the picture, and cut off at its sides', () => {
    const frame = clouds.canvas.parentElement;
    clouds.place(VIEW, {x: 400, y: 300, scale: 68});
    expect(frame?.style.transform).eq('translate(-516px, -436px) scale(2)');
    expect(frame?.style.overflow).eq('hidden');

    clouds.place(VIEW, VIEW);
    expect(frame?.style.transform).eq('');
  });

  it('paints the clouds on a copy of the picture where they are now', () => {
    const context = {setTransform: vi.fn(), drawImage: vi.fn(), resetTransform: vi.fn()};
    const still = document.createElement('canvas');
    vi.spyOn(still, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
    clouds.place(VIEW, VIEW);
    clouds.paintOn(still, FURTHEST);
    expect(context.drawImage.mock.calls).is.empty;

    // Two pixels per CSS pixel, and 30 more on both sides.
    Object.defineProperty(clouds.canvas.parentElement, 'clientHeight', {value: HEIGHT});
    Object.assign(still, {width: 2880, height: 2 * HEIGHT});
    Object.assign(clouds.canvas, {width: 2940, height: 2 * HEIGHT});
    clouds.paintOn(still, FURTHEST);
    expect(context.drawImage.mock.calls).deep.eq([[clouds.canvas, -30, 0]]);
    const [, , shear, , shift] = context.setTransform.mock.calls[0];
    expect(shear * 2 * VIEW.y + shift).is.closeTo(2 * 20.4, .001);
  });

  it('is empty until the board draws clouds, and leaves nothing behind', () => {
    expect(clouds.isEmpty).is.true;
    clouds.canvas.width = 100;
    expect(clouds.isEmpty).is.false;
    clouds.dispose();
    expect(container.children).is.empty;
  });
});
