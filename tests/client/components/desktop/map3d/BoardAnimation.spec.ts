import {expect} from 'chai';
import {afterEach, beforeEach, vi} from 'vitest';
import {BoardAnimation} from '@/client/components/desktop/map3d/BoardAnimation';
import {BoardMotion} from '@/client/components/desktop/map3d/BoardMotion';
import {SpaceId} from '@/common/Types';

describe('BoardAnimation', () => {
  let container: HTMLElement;
  let context: {clearRect: ReturnType<typeof vi.fn>, drawImage: ReturnType<typeof vi.fn>};
  let showContainer: (isIntersecting: boolean) => void;
  let disconnect: ReturnType<typeof vi.fn>;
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
    const animation = new BoardAnimation(container);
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
    expect(container.querySelectorAll('canvas')).has.length(1);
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
      expect(container.querySelectorAll('canvas')).has.length(1);

      run.resume(animation);
      expect(picturesIn1s()).is.greaterThan(0);
    });
  }

  it('does nothing on a board without anything that moves', () => {
    const animation = createRunning();
    animation.setMotion(motionOf('CITY'));
    expect(picturesIn1s()).eq(0);
    expect(container.querySelector('canvas')?.width).eq(0);

    animation.setMotion(motionOf('OCEAN'));
    expect(picturesIn1s()).is.greaterThan(0);
  });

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
