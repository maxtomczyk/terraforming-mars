import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import {defineComponent} from 'vue';
import {availableWidth, DeviceWidth, layoutForWidth, useScreenLayout} from '@/client/components/desktop/ScreenLayout';

const PORTRAIT = {type: 'portrait-primary'};
const LANDSCAPE = {type: 'landscape-primary'};

describe('ScreenLayout', () => {
  for (const {width, expected} of [
    {width: 375, expected: 'phone'},
    {width: 390, expected: 'phone'},
    {width: 430, expected: 'phone'},
    {width: 759, expected: 'phone'},
    {width: 760, expected: 'desktop'},
    {width: 1024, expected: 'desktop'},
    {width: 1440, expected: 'desktop'},
  ]) {
    it(`has the ${expected} layout at ${width}px`, () => {
      expect(layoutForWidth(width)).eq(expected);
    });
  }

  for (const run of [
    {name: 'a window on a computer', innerWidth: 1440, screen: {width: 1920, height: 1080, orientation: LANDSCAPE}, expected: 1440},
    {name: 'a narrow window on a computer', innerWidth: 500, screen: {width: 1920, height: 1080, orientation: LANDSCAPE}, expected: 500},
    // `index.html` asks for a page that is 1260 wide.
    {name: 'a phone before the page follows its width', innerWidth: 1260, screen: {width: 390, height: 844, orientation: PORTRAIT}, expected: 390},
    {name: 'a phone on its side', innerWidth: 1260, screen: {width: 844, height: 390, orientation: LANDSCAPE}, expected: 844},
    {name: 'a phone on its side that reports its upright size', innerWidth: 1260, screen: {width: 390, height: 844, orientation: LANDSCAPE}, expected: 844},
    {name: 'an old browser without an orientation', innerWidth: 1260, screen: {width: 390, height: 844}, expected: 390},
    {name: 'a wide screen that claims to be upright', innerWidth: 1440, screen: {width: 1440, height: 700, orientation: PORTRAIT}, expected: 1440},
    {name: 'no screen', innerWidth: 1024, screen: {width: 0, height: 0}, expected: 1024},
  ]) {
    it('knows the width of ' + run.name, () => {
      expect(availableWidth(run)).eq(run.expected);
    });
  }

  describe('on the page', () => {
    let viewport: HTMLMetaElement;

    beforeEach(() => {
      viewport = document.createElement('meta');
      viewport.name = 'viewport';
      viewport.content = 'width=1260';
      document.head.append(viewport);
    });
    afterEach(() => {
      viewport.remove();
      vi.unstubAllGlobals();
    });

    function resize(width: number, height: number) {
      vi.stubGlobal('innerWidth', width);
      vi.stubGlobal('innerHeight', height);
      window.dispatchEvent(new Event('resize'));
    }

    function createWrapper(deviceWidth?: DeviceWidth) {
      return mount(defineComponent({
        setup: () => useScreenLayout(deviceWidth),
        template: '<p>{{ isPhone }} {{ isShortPhone }}</p>',
      }));
    }

    it('follows the window, and the page follows the width of a phone', async () => {
      const wrapper = createWrapper();
      expect(wrapper.text()).eq('false false');
      expect(viewport.content).eq('width=1260');

      resize(390, 844);
      await wrapper.vm.$nextTick();
      expect(wrapper.text()).eq('true false');
      expect(viewport.content).contains('width=device-width');

      resize(375, 667);
      await wrapper.vm.$nextTick();
      expect(wrapper.text()).eq('true true');

      resize(844, 390);
      await wrapper.vm.$nextTick();
      expect(wrapper.text()).eq('false false');
      expect(viewport.content).eq('width=1260');
    });

    it('keeps the width of the device in both layouts when asked to', async () => {
      const wrapper = createWrapper('both');
      expect(wrapper.text()).eq('false false');
      expect(viewport.content).contains('width=device-width');

      resize(390, 844);
      await wrapper.vm.$nextTick();
      expect(wrapper.text()).eq('true false');
      resize(844, 390);
      await wrapper.vm.$nextTick();
      expect(viewport.content).contains('width=device-width');

      wrapper.unmount();
      expect(viewport.content).eq('width=1260');
    });

    it('leaves the page alone when asked to', () => {
      resize(390, 844);
      const wrapper = createWrapper('none');

      expect(wrapper.text()).eq('true false');
      expect(viewport.content).eq('width=1260');
    });

    it('leaves the page as it was', () => {
      resize(390, 844);
      const wrapper = createWrapper();
      expect(viewport.content).contains('width=device-width');

      wrapper.unmount();
      expect(viewport.content).eq('width=1260');
    });
  });
});
