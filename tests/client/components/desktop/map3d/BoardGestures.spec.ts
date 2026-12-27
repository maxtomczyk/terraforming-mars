import {expect} from 'chai';
import {afterEach, beforeEach, vi} from 'vitest';
import {BoardGestures} from '@/client/components/desktop/map3d/BoardGestures';

describe('BoardGestures', () => {
  const events = {onZoom: vi.fn(), onPan: vi.fn(), onReset: vi.fn(), onEnd: vi.fn()};
  const onClick = vi.fn();
  let surface: HTMLElement;
  let gestures: BoardGestures;

  beforeEach(() => {
    vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout']});
    surface = document.body.appendChild(document.createElement('div'));
    surface.innerHTML = '<div class="ground"></div><button class="mars-map-target"></button><button class="toggle"></button>';
    surface.addEventListener('click', onClick);
    gestures = new BoardGestures(surface, events, false);
  });
  afterEach(() => {
    gestures.dispose();
    surface.remove();
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  function fire(type: string, x: number, y: number, init: ConstructorParameters<typeof PointerEvent>[1] = {}, selector = '.ground') {
    // jsdom's `MouseEvent` ignores the id.
    const event = new MouseEvent(type, {bubbles: true, cancelable: true, clientX: x, clientY: y, buttons: 1, ...init});
    Object.assign(event, {pointerId: init.pointerId ?? 1});
    surface.querySelector(selector)?.dispatchEvent(event);
    return event;
  }

  function turnWheel(init: ConstructorParameters<typeof WheelEvent>[1]) {
    const event = new WheelEvent('wheel', {bubbles: true, cancelable: true, clientX: 7, clientY: 8, ...init});
    surface.firstElementChild?.dispatchEvent(event);
    return event;
  }

  for (const run of [
    {init: {deltaY: -100}, expected: 1.16},
    {init: {deltaY: 100}, expected: .86},
    {init: {deltaY: -3, deltaMode: 1}, expected: 1.07},
    {init: {deltaY: -5, ctrlKey: true}, expected: 1.05},
    {init: {deltaY: -9999}, expected: 1.49},
  ]) {
    it('zooms with the wheel ' + JSON.stringify(run), () => {
      expect(turnWheel(run.init).defaultPrevented).is.true;
      expect(events.onZoom.mock.calls[0][0]).closeTo(run.expected, .01);
      expect(events.onZoom.mock.calls[0].slice(1)).deep.eq([7, 8]);
    });
  }

  it('lets the page scroll where the map is a part of it', () => {
    gestures.dispose();
    gestures = new BoardGestures(surface, events, true);
    expect(turnWheel({deltaY: 100}).defaultPrevented).is.false;
    expect(events.onZoom.mock.calls).is.empty;

    expect(turnWheel({deltaY: 100, ctrlKey: true}).defaultPrevented).is.true;
    expect(events.onZoom.mock.calls).has.length(1);
  });

  it('moves the board with a drag, which is not a click', () => {
    gestures.setZoomed(true);
    fire('pointerdown', 10, 10);
    fire('pointermove', 12, 11);
    expect(events.onPan.mock.calls).is.empty;
    fire('pointermove', 20, 15);
    fire('pointermove', 25, 14);
    expect(gestures.isDragging).is.true;
    fire('pointerup', 25, 14);
    expect(gestures.isDragging).is.false;
    expect(events.onEnd.mock.calls).has.length(1);
    fire('click', 25, 14, {}, '.mars-map-target');

    const total = events.onPan.mock.calls.reduce(([x, y], [right, down]) => [x + right, y + down], [0, 0]);
    expect(total).deep.eq([15, 4]);
    expect(onClick.mock.calls).is.empty;

    vi.runAllTimers();
    fire('click', 25, 14);
    expect(onClick.mock.calls).has.length(1);
  });

  it('leaves a click alone, also when the hand shakes', () => {
    gestures.setZoomed(true);
    fire('pointerdown', 10, 10, {}, '.mars-map-target');
    fire('pointermove', 12, 11, {}, '.mars-map-target');
    fire('pointerup', 12, 11, {}, '.mars-map-target');
    fire('click', 12, 11, {}, '.mars-map-target');
    expect(events.onPan.mock.calls).is.empty;
    expect(onClick.mock.calls).has.length(1);
  });

  for (const run of [
    {name: 'the whole board is in sight', prepare: () => {}, init: {}, selector: '.ground'},
    {name: 'it starts on a button', prepare: () => gestures.setZoomed(true), init: {}, selector: '.toggle'},
    {name: 'it is not the main button', prepare: () => gestures.setZoomed(true), init: {button: 2}, selector: '.ground'},
  ]) {
    it('does not drag when ' + run.name, () => {
      run.prepare();
      fire('pointerdown', 10, 10, run.init, run.selector);
      fire('pointermove', 50, 50, run.init, run.selector);
      expect(events.onPan.mock.calls).is.empty;
    });
  }

  it('zooms with two fingers', () => {
    fire('pointerdown', 100, 100, {pointerId: 1});
    fire('pointerdown', 200, 100, {pointerId: 2});
    fire('pointermove', 250, 100, {pointerId: 2});
    expect(events.onZoom.mock.calls).deep.eq([[1.5, 175, 100]]);
    expect(events.onPan.mock.calls).deep.eq([[25, 0]]);
  });

  it('lets one finger scroll the page while the whole board is in sight', () => {
    expect(surface.style.touchAction).eq('pan-x pan-y');
    gestures.setZoomed(true);
    expect(surface.style.touchAction).eq('none');
  });

  for (const run of [
    {selector: '.ground', expected: 1},
    {selector: '.toggle', expected: 0},
    {selector: '.mars-map-target', expected: 0},
  ]) {
    it('goes back with a double click ' + JSON.stringify(run), () => {
      fire('dblclick', 1, 1, {}, run.selector);
      expect(events.onReset.mock.calls).has.length(run.expected);
    });
  }

  it('leaves nothing behind', () => {
    gestures.setZoomed(true);
    gestures.dispose();
    turnWheel({deltaY: 100});
    fire('dblclick', 1, 1);
    expect(events.onZoom.mock.calls).is.empty;
    expect(events.onReset.mock.calls).is.empty;
    expect(surface.getAttribute('style') ?? '').eq('');
  });
});
