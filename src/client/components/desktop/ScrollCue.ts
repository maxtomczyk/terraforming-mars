import {Ref, ref, watch} from 'vue';

/** Pixels that may be out of view without a cue. Positions are often not whole numbers. */
const TOLERANCE = 2;

/** The sides of a scrolling element on which there is more to see. */
export type ScrollCue = {
  before: boolean;
  after: boolean;
};

/** Sizes along the axis that scrolls: `scrollTop`, `clientHeight` and `scrollHeight`, or their sideways versions. */
export type ScrollPosition = {
  offset: number;
  visible: number;
  total: number;
};

export function getScrollCue({offset, visible, total}: ScrollPosition): ScrollCue {
  return {
    before: offset > TOLERANCE,
    after: total - visible - offset > TOLERANCE,
  };
}

/**
 * Follows on which sides a list that scrolls vertically has more to see.
 *
 * `desktop-list` in `desktop.less` turns the result into a fade.
 */
export function useScrollCue(list: Readonly<Ref<HTMLElement | null | undefined>>): Readonly<Ref<ScrollCue>> {
  const cue = ref<ScrollCue>({before: false, after: false});

  watch(list, (element, _, onCleanup) => {
    cue.value = {before: false, after: false};
    // Vue sets the ref to `null` when the list leaves the page.
    if (element === undefined || element === null) {
      return;
    }
    const measure = () => {
      cue.value = getScrollCue({offset: element.scrollTop, visible: element.clientHeight, total: element.scrollHeight});
    };
    // The list keeps its size when its contents grow, so those are observed too. Observing something also reports it once.
    const sizes = new ResizeObserver(measure);
    const observeSizes = () => {
      sizes.disconnect();
      for (const target of [element, ...element.children]) {
        sizes.observe(target);
      }
    };
    const contents = new MutationObserver(observeSizes);

    observeSizes();
    contents.observe(element, {childList: true});
    element.addEventListener('scroll', measure, {passive: true});
    onCleanup(() => {
      sizes.disconnect();
      contents.disconnect();
      element.removeEventListener('scroll', measure);
    });
  }, {immediate: true, flush: 'post'});

  return cue;
}
