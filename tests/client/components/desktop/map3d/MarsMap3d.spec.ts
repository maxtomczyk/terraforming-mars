import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, beforeEach, vi} from 'vitest';
import {BoardLayout} from '@/client/components/desktop/BoardLayout';
import MarsMap3d from '@/client/components/desktop/map3d/MarsMap3d.vue';
import {GameModel} from '@/common/models/GameModel';
import {globalConfig} from '../../getLocalVue';
import ownTurn from '../fixtures/own-turn.json';

describe('MarsMap3d', () => {
  beforeEach(() => {
    // jsdom has no WebGL, so a test can't show the planet.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function createWrapper(backdrop?: HTMLElement) {
    const {fields} = new BoardLayout((ownTurn.game as unknown as GameModel).spaces);
    return mount(MarsMap3d, {
      ...globalConfig,
      props: {fields, greening: 0, tilesHidden: false, region: {width: 698, height: 513}, mapSize: {width: 792, height: 652}, backdrop},
    });
  }

  it('says when the browser cannot show it, and can still be removed', () => {
    const wrapper = createWrapper();

    expect(wrapper.attributes('aria-hidden')).eq('true');
    expect(wrapper.emitted('failed')).has.length(1);
    expect(wrapper.emitted('ready')).is.undefined;
    expect(vi.mocked(console.warn).mock.calls.map(([message]) => message)).to.contain('Cannot show the map in 3D.');
    expect(() => wrapper.unmount()).does.not.throw();
  });

  it('puts the planet behind the screen, and takes it away again', () => {
    const backdrop = document.createElement('div');
    const wrapper = createWrapper(backdrop);
    expect(backdrop.querySelector('[data-test=planet]')).is.not.null;
    expect(wrapper.element.children).is.empty;

    wrapper.unmount();
    expect(backdrop.children).is.empty;
  });
});
