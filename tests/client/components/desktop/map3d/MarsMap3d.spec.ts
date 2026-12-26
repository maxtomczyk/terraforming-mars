import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import {MapProjection} from '@/client/components/desktop/map3d/MapProjection';
import MarsMap3d from '@/client/components/desktop/map3d/MarsMap3d.vue';
import {useFakeLocalStorage} from '../../FakeLocalStorage';
import {globalConfig} from '../../getLocalVue';

describe('MarsMap3d', () => {
  useFakeLocalStorage();

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // jsdom has no WebGL, so this is as far as a test can go.
  it('says when the browser cannot show it, and can still be removed', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const wrapper = mount(MarsMap3d, {
      ...globalConfig,
      props: {projection: MapProjection.forMapHeight(652), fields: [], greening: 0, scale: 1, tilesHidden: false},
    });

    expect(wrapper.find('[data-test=canvas]').attributes('aria-hidden')).eq('true');
    expect(wrapper.emitted('failed')).has.length(1);
    expect(wrapper.emitted('ready')).is.undefined;
    expect(warn.mock.calls.map(([message]) => message)).to.contain('Cannot show the map in 3D.');
    expect(() => wrapper.unmount()).does.not.throw();
  });
});
