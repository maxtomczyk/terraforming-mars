export type GestureEvents = {
  /** Zooms by `factor` around a point of the window. */
  onZoom: (factor: number, clientX: number, clientY: number) => void;
  /** Moves the board, in CSS pixels. */
  onPan: (right: number, down: number) => void;
  /** Called when the player lets go of the board. */
  onEnd: () => void;
  /** Shows the whole board again. */
  onReset: () => void;
};

/** How far the pointer moves before a click becomes a drag, in px. */
const DRAG_START = 5;
/** Pixels per line and per page, for mice that don't report the wheel in pixels. */
const WHEEL_UNITS = [1, 16, 400];
/** One notch of most wheels is 100 px, which then zooms by a sixth. */
const WHEEL_SPEED = .0015;
/** Browsers report two fingers on a touchpad as a wheel with Ctrl, and much smaller steps. */
const PINCH_SPEED = .01;
/** The most that one event of the wheel zooms, as a power of e. */
const LARGEST_WHEEL_STEP = .4;

type Pointer = {x: number, y: number};

/**
 * The mouse and the fingers on the 3D map: the wheel and two fingers zoom, a drag moves the board, and a double click
 * goes back.
 *
 * Leaves clicks and the keyboard alone, and also the scrolling of the page while the board can't move.
 */
export class BoardGestures {
  /** The fingers or the mouse button that are down. */
  private readonly pointers = new Map<number, Pointer>();
  /** Where the first pointer went down. `undefined` once it is a drag. */
  private start: Pointer | undefined;
  private isZoomed = false;

  /** With `needsCtrl`, a wheel without Ctrl scrolls the page, as on a map inside of an article. */
  public constructor(
    private readonly surface: HTMLElement,
    private readonly events: GestureEvents,
    private readonly needsCtrl: boolean) {
    // Not passive, because they have to stop the browser from scrolling.
    surface.addEventListener('wheel', this.onWheel, {passive: false});
    surface.addEventListener('touchmove', this.onTouchMove, {passive: false});
    surface.addEventListener('pointerdown', this.onDown);
    surface.addEventListener('pointermove', this.onMove);
    surface.addEventListener('pointerup', this.onUp);
    surface.addEventListener('pointercancel', this.onUp);
    surface.addEventListener('dblclick', this.onDoubleClick);
    this.setZoomed(false);
  }

  /** Tells if there is something to drag. If not, one finger scrolls the page. */
  public setZoomed(isZoomed: boolean): void {
    this.isZoomed = isZoomed;
    this.surface.style.touchAction = isZoomed ? 'none' : 'pan-x pan-y';
    this.surface.style.cursor = isZoomed ? 'grab' : '';
    this.surface.style.userSelect = isZoomed ? 'none' : '';
  }

  /** True from the start of a drag until the player lets go. */
  public get isDragging(): boolean {
    return this.pointers.size > 0 && this.start === undefined;
  }

  public dispose(): void {
    this.surface.removeEventListener('wheel', this.onWheel);
    this.surface.removeEventListener('touchmove', this.onTouchMove);
    this.surface.removeEventListener('pointerdown', this.onDown);
    this.surface.removeEventListener('pointermove', this.onMove);
    this.surface.removeEventListener('pointerup', this.onUp);
    this.surface.removeEventListener('pointercancel', this.onUp);
    this.surface.removeEventListener('dblclick', this.onDoubleClick);
    window.removeEventListener('click', this.stopClick, true);
    this.surface.style.touchAction = '';
    this.surface.style.cursor = '';
    this.surface.style.userSelect = '';
  }

  private readonly onWheel = (event: WheelEvent) => {
    const {deltaY, deltaMode, ctrlKey, clientX, clientY} = event;
    if (deltaY === 0 || (this.needsCtrl && !ctrlKey)) {
      return;
    }
    // Also when nothing changes at the limit. Otherwise, the browser would zoom the page or scroll it at the end.
    event.preventDefault();
    const pixels = deltaY * WHEEL_UNITS[deltaMode];
    const step = -pixels * (ctrlKey && Math.abs(pixels) < 50 ? PINCH_SPEED : WHEEL_SPEED);
    this.events.onZoom(Math.exp(Math.min(LARGEST_WHEEL_STEP, Math.max(-LARGEST_WHEEL_STEP, step))), clientX, clientY);
  };

  private readonly onTouchMove = (event: TouchEvent) => {
    if (event.touches.length === 2 && event.cancelable) {
      event.preventDefault();
    }
  };

  private readonly onDown = (event: PointerEvent) => {
    window.removeEventListener('click', this.stopClick, true);
    if (event.button !== 0 || BoardGestures.isControl(event)) {
      return;
    }
    const point = {x: event.clientX, y: event.clientY};
    this.start = this.pointers.size === 0 ? point : undefined;
    this.pointers.set(event.pointerId, point);
  };

  private readonly onMove = (event: PointerEvent) => {
    const before = this.pointers.get(event.pointerId);
    if (before === undefined) {
      return;
    }
    if (event.buttons === 0) {
      // The button went up outside of the window.
      this.pointers.clear();
      this.events.onEnd();
      return;
    }
    const point = {x: event.clientX, y: event.clientY};
    const other = Array.from(this.pointers).find(([id]) => id !== event.pointerId)?.[1];
    if (other !== undefined) {
      this.pointers.set(event.pointerId, point);
      const factor = distance(point, other) / Math.max(1, distance(before, other));
      this.events.onPan((point.x - before.x) / 2, (point.y - before.y) / 2);
      this.events.onZoom(factor, (point.x + other.x) / 2, (point.y + other.y) / 2);
      return;
    }
    if (!this.isZoomed || (this.start !== undefined && distance(this.start, point) < DRAG_START)) {
      return;
    }
    if (this.start !== undefined) {
      this.start = undefined;
      // Goes on outside of the map, until the button is up.
      this.surface.setPointerCapture?.(event.pointerId);
      this.surface.style.cursor = 'grabbing';
    }
    this.pointers.set(event.pointerId, point);
    this.events.onPan(point.x - before.x, point.y - before.y);
  };

  private readonly onUp = (event: PointerEvent) => {
    if (!this.pointers.delete(event.pointerId)) {
      return;
    }
    if (this.start === undefined && event.type === 'pointerup') {
      // The browser makes a click of the drag, which must not choose a space.
      window.addEventListener('click', this.stopClick, true);
      window.setTimeout(() => window.removeEventListener('click', this.stopClick, true));
    }
    this.surface.style.cursor = this.isZoomed ? 'grab' : '';
    this.events.onEnd();
  };

  private readonly stopClick = (event: Event) => {
    window.removeEventListener('click', this.stopClick, true);
    event.stopPropagation();
    event.preventDefault();
  };

  private readonly onDoubleClick = (event: MouseEvent) => {
    if (!BoardGestures.isControl(event) && (event.target as Element).closest('.mars-map-target') === null) {
      this.events.onReset();
    }
  };

  /** True on the buttons above the map, but not on a space that the player may choose. */
  private static isControl(event: Event): boolean {
    const control = (event.target as Element).closest('button, a');
    return control !== null && !control.classList.contains('mars-map-target');
  }
}

function distance(a: Pointer, b: Pointer): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
