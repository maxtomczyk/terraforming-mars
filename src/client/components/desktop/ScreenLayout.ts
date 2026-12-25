import {computed, onBeforeUnmount, onMounted, readonly, Ref, ref, watch} from 'vue';

/** `desktop` has every region side by side. `phone` stacks them, and shows the side panel as a drawer. */
export type ScreenLayout = 'desktop' | 'phone';

/** Narrower screens than this, in CSS pixels, get the phone layout. */
export const PHONE_BREAKPOINT = 760;
/** Phone screens lower than this, in CSS pixels, have no room for whole cards below the map. */
export const SHORT_PHONE_HEIGHT = 740;

const DEVICE_VIEWPORT = 'width=device-width, initial-scale=1, viewport-fit=cover';

type Sizes = {
  innerWidth: number;
  screen: {width: number, height: number, orientation?: {type: string}};
};

export function layoutForWidth(width: number): ScreenLayout {
  return width < PHONE_BREAKPOINT ? 'phone' : 'desktop';
}

/**
 * The width that the page has, or would have if it followed the width of the device.
 *
 * `index.html` asks mobile browsers for a page 1260 wide, so on a phone `innerWidth` alone would always be wide.
 */
export function availableWidth({innerWidth, screen}: Sizes): number {
  const {width, height, orientation} = screen;
  // Some phones report the size of the upright device even when they lie on their side.
  const deviceWidth = orientation?.type.startsWith('landscape') ? Math.max(width, height) : width;
  // Without a screen, as in jsdom, the size is 0.
  return deviceWidth === 0 ? innerWidth : Math.min(innerWidth, deviceWidth);
}

/**
 * Follows which layout fits, for as long as the component is mounted.
 *
 * With the phone layout, the page gets the width of the device. The desktop layout keeps the viewport of the page.
 */
export function useScreenLayout(): {isPhone: Readonly<Ref<boolean>>, isShortPhone: Readonly<Ref<boolean>>} {
  const layout = ref(layoutForWidth(availableWidth(window)));
  const height = ref(window.innerHeight);
  const isPhone = computed(() => layout.value === 'phone');
  // While the page is wide and scaled down, its height says nothing. It is measured again when the viewport changes.
  const isShortPhone = computed(() => isPhone.value && height.value < SHORT_PHONE_HEIGHT);

  function measure() {
    layout.value = layoutForWidth(availableWidth(window));
    height.value = window.innerHeight;
  }

  let viewport: Element | null = null;
  let originalViewport = '';

  watch(isPhone, (isPhone) => {
    viewport?.setAttribute('content', isPhone ? DEVICE_VIEWPORT : originalViewport);
  });

  onMounted(() => {
    viewport = document.querySelector('meta[name="viewport"]');
    originalViewport = viewport?.getAttribute('content') ?? '';
    if (isPhone.value) {
      viewport?.setAttribute('content', DEVICE_VIEWPORT);
    }
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    measure();
  });

  onBeforeUnmount(() => {
    viewport?.setAttribute('content', originalViewport);
    window.removeEventListener('resize', measure);
    window.removeEventListener('orientationchange', measure);
  });

  return {isPhone, isShortPhone: readonly(isShortPhone)};
}
