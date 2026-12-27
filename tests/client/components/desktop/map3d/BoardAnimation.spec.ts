import {expect} from 'chai';
import {afterEach, beforeEach, vi} from 'vitest';
import {BoardAnimation} from '@/client/components/desktop/map3d/BoardAnimation';
import {BoardMotion} from '@/client/components/desktop/map3d/BoardMotion';
import {SpaceId} from '@/common/Types';

describe('BoardAnimation', () => {
  /** The layer of the water and the smoke. */
  const LAYER = ':scope > canvas';
  let container: HTMLElement;
  let context: {clearRect: ReturnType<typeof vi.fn>, drawImage: ReturnType<typeof vi.fn>};
  let showContainer: (isIntersecting: boolean) => void;
  let disconnect: ReturnType<typeof vi.fn>;
  let onClouds: ReturnType<typeof vi.fn<(canvas: HTMLCanvasElement | undefined) => void>>;
  let reducedMotion: EventTarget & {matches: boolean};
  let visibility: Document['visibilityState'];

  beforeEach(() => {
    vi.useFakeTimers({toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance']});
    container = document.createElement('div');
    context = {clearRect: vi.fn(), drawImage: vi.fn()};
    const gradient = {addColorStop: () => {}};
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      ...context,
      createRadialGradient: () => gradient,
      createLinearGradient: () => gradient,
      fillRect: () => {},
      moveTo: () => {},
      quadraticCurveTo: () => {},
      stroke: () => {},
    } as unknown as CanvasRenderingContext2D);
    disconnect = vi.fn();
    onClouds = vi.fn();
    vi.stubGlobal('IntersectionObserver', class {
      public observe = () => {};
      public disconnect = disconnect;
      constructor(callback: (entries: Array<{isIntersecting: boolean}>) => void) {
        showContainer = (isIntersecting) => callback([{isIntersecting}]);
      }
    });
    reducedMotion = Object.assign(new EventTarget(), {matches: false});
    vi.stubGlobal('matchMedia', () => reducedMotion);
    visibility = 'visible';
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function motionOf(tile: 'OCEAN' | 'CITY'): BoardMotion {
    const id: SpaceId = '03';
    return new BoardMotion([{id, row: 0, col: 0, tile}], new Map([[id, {x: 100, y: 100, matrix: [1, 0, 0, 1]}]]), () => ({x: 100, y: 80}));
  }

  function createRunning(): BoardAnimation {
    const animation = new BoardAnimation(container, onClouds);
    animation.setEnabled(true);
    animation.setMotion(motionOf('OCEAN'));
    animation.release();
    showContainer(true);
    return animation;
  }

  /** The number of pictures in the next second. */
  function picturesIn1s(): number {
    context.clearRect.mockClear();
    vi.advanceTimersByTime(1000);
    return context.clearRect.mock.calls.length;
  }

  function setReducedMotion(matches: boolean) {
    reducedMotion.matches = matches;
    reducedMotion.dispatchEvent(new Event('change'));
  }

  function setVisibility(state: Document['visibilityState']) {
    visibility = state;
    document.dispatchEvent(new Event('visibilitychange'));
  }

  it('draws at most 30 pictures per second, on a layer of its own', () => {
    createRunning();
    expect(picturesIn1s()).is.within(20, 31);
    expect(context.drawImage.mock.calls).is.not.empty;
    expect(container.querySelectorAll(LAYER)).has.length(1);
  });

  it('starts with nothing on the layer', () => {
    createRunning();
    vi.advanceTimersByTime(17);
    expect(context.clearRect.mock.calls).has.length(1);
    expect(context.drawImage.mock.calls).is.empty;
  });

  it('adds no layer for players who asked for less motion', () => {
    reducedMotion.matches = true;
    createRunning();
    expect(picturesIn1s()).eq(0);
    expect(container.children).is.empty;

    setReducedMotion(false);
    expect(picturesIn1s()).is.greaterThan(0);

    setReducedMotion(true);
    expect(picturesIn1s()).eq(0);
    expect(container.children).is.empty;
  });

  it('removes the layer when the player turns animations off', () => {
    const animation = createRunning();
    animation.setEnabled(false);
    expect(picturesIn1s()).eq(0);
    expect(container.children).is.empty;
  });

  for (const run of [
    {name: 'the tab is hidden', pause: () => setVisibility('hidden'), resume: () => setVisibility('visible')},
    {name: 'the board is out of sight', pause: () => showContainer(false), resume: () => showContainer(true)},
    {name: 'the board is being drawn', pause: (it: BoardAnimation) => it.hold(), resume: (it: BoardAnimation) => it.release()},
  ]) {
    it('pauses with the last picture while ' + run.name, () => {
      const animation = createRunning();
      expect(picturesIn1s()).is.greaterThan(0);

      run.pause(animation);
      expect(picturesIn1s()).eq(0);
      expect(vi.getTimerCount()).eq(0);
      expect(container.querySelectorAll(LAYER)).has.length(1);

      run.resume(animation);
      expect(picturesIn1s()).is.greaterThan(0);
    });
  }

  it('does nothing on a board without anything that moves', () => {
    const animation = createRunning();
    animation.setMotion(motionOf('CITY'));
    expect(picturesIn1s()).eq(0);
    expect(container.querySelector<HTMLCanvasElement>(LAYER)?.width).eq(0);

    animation.setMotion(motionOf('OCEAN'));
    expect(picturesIn1s()).is.greaterThan(0);
  });

  /** Draws clouds, as `Board3D` does, on a board without anything else that moves. */
  function createCloudy(): {animation: BoardAnimation, canvas: HTMLCanvasElement} {
    const animation = new BoardAnimation(container, onClouds);
    animation.setEnabled(true);
    const canvas = onClouds.mock.lastCall?.[0];
    if (canvas === undefined) {
      throw new Error('There is no canvas for the clouds');
    }
    canvas.width = 100;
    animation.setMotion(motionOf('CITY'));
    animation.placeClouds({x: 458, y: 368, scale: 34}, {x: 458, y: 368, scale: 34});
    showContainer(true);
    animation.release();
    return {animation, canvas};
  }

  /** Whether the clouds move in the next second. */
  function cloudsMove(canvas: HTMLCanvasElement): boolean {
    const before = canvas.style.transform;
    vi.advanceTimersByTime(1000);
    return canvas.style.transform !== before;
  }

  it('moves the clouds, also without water and smoke', () => {
    const {canvas} = createCloudy();
    expect(container.contains(canvas)).is.true;
    expect(cloudsMove(canvas)).is.true;
    expect(container.querySelectorAll(LAYER)).is.empty;
  });

  for (const run of [
    {name: 'the tab is hidden', pause: () => setVisibility('hidden'), resume: () => setVisibility('visible')},
    {name: 'the board is out of sight', pause: () => showContainer(false), resume: () => showContainer(true)},
    {name: 'the board is moved or drawn', pause: (it: BoardAnimation) => it.hold(), resume: (it: BoardAnimation) => it.release()},
  ]) {
    it('keeps the clouds in place while ' + run.name, () => {
      const {animation, canvas} = createCloudy();
      expect(cloudsMove(canvas)).is.true;

      run.pause(animation);
      expect(cloudsMove(canvas)).is.false;
      expect(vi.getTimerCount()).eq(0);

      run.resume(animation);
      expect(cloudsMove(canvas)).is.true;
    });
  }

  for (const run of [
    {name: 'players who asked for less motion', stop: () => setReducedMotion(true), start: () => setReducedMotion(false)},
    {name: 'players who turned animations off', stop: (it: BoardAnimation) => it.setEnabled(false), start: (it: BoardAnimation) => it.setEnabled(true)},
  ]) {
    it('puts the clouds back into the picture for ' + run.name, () => {
      const {animation} = createCloudy();
      run.stop(animation);
      expect(onClouds.mock.lastCall).deep.eq([undefined]);
      expect(container.children).is.empty;
      expect(vi.getTimerCount()).eq(0);

      run.start(animation);
      expect(onClouds.mock.lastCall?.[0]).is.instanceOf(HTMLCanvasElement);
      expect(onClouds.mock.calls).has.length(3);
    });
  }

  it('leaves nothing behind', () => {
    const animation = createRunning();
    animation.dispose();
    setVisibility('visible');
    setReducedMotion(false);

    expect(picturesIn1s()).eq(0);
    expect(vi.getTimerCount()).eq(0);
    expect(container.children).is.empty;
    expect(disconnect.mock.calls).has.length(1);
  });
});
