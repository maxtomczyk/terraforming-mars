import {vi} from 'vitest';
import {nextTick} from 'vue';

type Layout = {scrollTop: number, clientHeight: number, scrollHeight: number};

/** Replaces `ResizeObserver`, which jsdom doesn't have because it has no layout. Undo with `vi.unstubAllGlobals`. */
export class FakeResizeObserver {
  private static readonly all = new Set<FakeResizeObserver>();
  private readonly targets = new Set<Element>();

  public constructor(private readonly callback: () => void) {}

  public static install() {
    FakeResizeObserver.all.clear();
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  }

  /** Reports a new size of an element to whoever observes it. */
  public static async resize(element: Element) {
    for (const observer of FakeResizeObserver.all) {
      if (observer.targets.has(element)) {
        observer.callback();
      }
    }
    await nextTick();
  }

  public static isObserved(element: Element): boolean {
    return Array.from(FakeResizeObserver.all).some((observer) => observer.targets.has(element));
  }

  public observe(element: Element) {
    FakeResizeObserver.all.add(this);
    this.targets.add(element);
  }

  public disconnect() {
    this.targets.clear();
  }
}

/** Gives an element the layout that jsdom lacks. */
export function setLayout(element: Element, layout: Partial<Layout>) {
  for (const [name, value] of Object.entries(layout)) {
    Object.defineProperty(element, name, {value, configurable: true});
  }
}

/** The sides of a list that fade. */
export function fadesOf(element: Element): {before: boolean, after: boolean} {
  return {
    before: element.classList.contains('desktop-list--more-before'),
    after: element.classList.contains('desktop-list--more-after'),
  };
}
