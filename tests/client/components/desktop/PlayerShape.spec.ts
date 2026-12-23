import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import PlayerShape from '@/client/components/desktop/PlayerShape.vue';
import {Color, PLAYER_COLORS} from '@/common/Color';
import {globalConfig} from '../getLocalVue';

describe('PlayerShape', () => {
  it('has another shape and fill for every color', () => {
    const colors: ReadonlyArray<Color> = [...PLAYER_COLORS, 'neutral', 'bronze'];
    const wrappers = colors.map((color) => shallowMount(PlayerShape, {...globalConfig, props: {color}}));
    const shapes = wrappers.map((wrapper) => wrapper.find('path').attributes('d'));

    expect(shapes).does.not.include('');
    expect(new Set(shapes).size).eq(colors.length);
    expect(new Set(wrappers.map((wrapper) => wrapper.attributes('style'))).size).eq(colors.length);
  });
});
