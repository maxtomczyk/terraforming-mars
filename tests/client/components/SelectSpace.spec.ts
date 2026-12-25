import {mount, shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach} from 'vitest';
import {globalConfig} from './getLocalVue';
import SelectSpace from '@/client/components/SelectSpace.vue';
import {MapSelection} from '@/client/components/desktop/MapSelection';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {SpaceId} from '@/common/Types';
import {useFakeLocalStorage} from './FakeLocalStorage';
import {PlayerViewModel} from '@/common/models/PlayerModel';

describe('SelectSpace', () => {
  useFakeLocalStorage();

  let saved: Array<unknown>;

  beforeEach(() => {
    PreferencesManager.resetForTest();
    saved = [];
  });
  afterEach(() => {
    PreferencesManager.resetForTest();
    document.body.replaceChildren();
  });

  /** Mounts the prompt with its dialog, on the desktop screen if there is a `mapSelection`. */
  function createWrapper(spaces: ReadonlyArray<SpaceId>, mapSelection?: MapSelection) {
    return mount(SelectSpace, {
      ...globalConfig,
      global: {...globalConfig.global, provide: mapSelection && {[MapSelection.KEY as symbol]: mapSelection}},
      props: {
        playerView: {} as PlayerViewModel,
        playerinput: {
          title: 'Select a space',
          buttonLabel: 'Save',
          type: 'space',
          spaces: spaces,
        },
        onsave: (out: unknown) => saved.push(out),
        showsave: true,
        showtitle: true,
      },
    });
  }

  type Wrapper = ReturnType<typeof createWrapper>;

  function accept(wrapper: Wrapper) {
    return wrapper.find('dialog .btn-primary').trigger('click');
  }

  function dismiss(wrapper: Wrapper) {
    return wrapper.find('dialog button:not(.btn-primary)').trigger('click');
  }

  /** Adds a board with one element per space to the page. */
  function createBoard(id: string, spaces: ReadonlyArray<SpaceId>): Array<HTMLElement> {
    const board = document.createElement('div');
    board.id = id;
    const tiles = spaces.map((spaceId) => {
      const tile = document.createElement('div');
      tile.classList.add('board-space-selectable');
      tile.setAttribute('data_space_id', spaceId);
      return tile;
    });
    board.append(...tiles);
    document.body.append(board);
    return tiles;
  }

  function isAvailable(tile: HTMLElement): boolean {
    return tile.classList.contains('board-space--available');
  }

  it('mounts without errors', () => {
    const wrapper = shallowMount(SelectSpace, {
      ...globalConfig,
      props: {
        playerView: {} as PlayerViewModel,
        playerinput: {
          title: 'Select a space',
          buttonLabel: 'Save',
          type: 'space',
          spaces: [],
        },
        onsave: () => {},
        showsave: true,
        showtitle: true,
      },
    });
    expect(wrapper.exists()).to.be.true;
  });

  it('clears board highlights and click handlers on unmount', () => {
    const [tile] = createBoard('main_board', ['03']);

    const wrapper = createWrapper(['03']);

    expect(isAvailable(tile)).is.true;
    expect(tile.onclick).is.not.null;

    wrapper.unmount();

    expect(isAvailable(tile)).is.false;
    expect(tile.onclick).is.null;
  });

  it('places a tile on the old board', async () => {
    const [first, second, illegal] = createBoard('main_board', ['03', '04', '05']);
    const wrapper = createWrapper(['03', '04']);
    expect([first, second, illegal].map(isAvailable)).deep.eq([true, true, false]);

    illegal.click();
    second.click();
    expect([first, second, illegal].map(isAvailable)).deep.eq([false, false, false]);
    expect(saved).is.empty;

    await accept(wrapper);

    expect(saved).deep.eq([{type: 'space', spaceId: '04'}]);
    expect(second.classList.contains('board-space--selected')).is.true;
    expect(first.onclick).is.null;
  });

  it('offers the spaces of the old board again after a dismissal', async () => {
    const tiles = createBoard('main_board', ['03', '04']);
    const wrapper = createWrapper(['03', '04']);

    tiles[0].click();
    await dismiss(wrapper);

    expect(tiles.map(isAvailable)).deep.eq([true, true]);
    expect(saved).is.empty;
  });

  it('leaves the old board as it is when Esc closes the dialog', async () => {
    const tiles = createBoard('main_board', ['03', '04']);
    const wrapper = createWrapper(['03', '04']);

    tiles[0].click();
    await wrapper.find('dialog').trigger('cancel');

    expect(tiles.map(isAvailable)).deep.eq([false, false]);
  });

  it('offers its spaces on the desktop map while mounted', () => {
    const mapSelection = new MapSelection();

    const wrapper = createWrapper(['03', '04'], mapSelection);
    expect([...mapSelection.spaces ?? []]).deep.eq(['03', '04']);
    expect(mapSelection.title).eq('Select a space');

    wrapper.unmount();
    expect(mapSelection.spaces).is.undefined;
  });

  it('places a tile on the desktop map after confirmation', async () => {
    const mapSelection = new MapSelection();
    const wrapper = createWrapper(['03', '04'], mapSelection);

    mapSelection.select('04');
    expect(saved).is.empty;

    await accept(wrapper);
    expect(saved).deep.eq([{type: 'space', spaceId: '04'}]);
    expect(mapSelection.selected).eq('04');
  });

  it('can place again after the server rejected a space of the desktop map', async () => {
    const mapSelection = new MapSelection();
    const wrapper = createWrapper(['03', '04'], mapSelection);
    mapSelection.select('04');
    await accept(wrapper);

    mapSelection.select('03');
    await accept(wrapper);

    expect(saved).deep.eq([{type: 'space', spaceId: '04'}, {type: 'space', spaceId: '03'}]);
  });

  it('places a tile on the desktop map at once without the confirmation', () => {
    PreferencesManager.INSTANCE.set('hide_tile_confirmation', true);
    const mapSelection = new MapSelection();
    createWrapper(['03'], mapSelection);

    mapSelection.select('03');

    expect(saved).deep.eq([{type: 'space', spaceId: '03'}]);
  });

  for (const run of [
    {name: 'No', close: dismiss},
    {name: 'Esc', close: (wrapper: Wrapper) => wrapper.find('dialog').trigger('cancel')},
  ]) {
    it('undoes the choice on the desktop map: ' + run.name, async () => {
      const mapSelection = new MapSelection();
      const wrapper = createWrapper(['03', '04'], mapSelection);
      mapSelection.select('03');

      await run.close(wrapper);

      expect(mapSelection.selected).is.undefined;
      expect(saved).is.empty;

      mapSelection.select('04');
      await accept(wrapper);
      expect(saved).deep.eq([{type: 'space', spaceId: '04'}]);
    });
  }

  for (const key of ['Enter', ' ']) {
    it(`places a tile on the Moon next to the desktop map with the key "${key}"`, async () => {
      const [tile, illegal] = createBoard('moon_board', ['m05', 'm06']);
      const wrapper = createWrapper(['m05'], new MapSelection());
      expect(tile.tabIndex).eq(0);
      expect(tile.getAttribute('aria-label')).eq('Select space m05');
      expect(illegal.hasAttribute('tabindex')).is.false;

      tile.dispatchEvent(new KeyboardEvent('keydown', {key: 'Tab'}));
      expect(isAvailable(tile)).is.true;
      tile.dispatchEvent(new KeyboardEvent('keydown', {key}));
      await accept(wrapper);
      expect(saved).deep.eq([{type: 'space', spaceId: 'm05'}]);

      wrapper.unmount();
      expect(tile.getAttributeNames()).has.members(['class', 'data_space_id']);
      expect(tile.onkeydown).is.null;
    });
  }

  it('leaves the keyboard alone in the old view', () => {
    const [tile] = createBoard('moon_board', ['m05']);

    createWrapper(['m05']);

    expect(tile.getAttributeNames()).has.members(['class', 'data_space_id']);
    expect(tile.onkeydown).is.null;
  });

  it('places a tile on the Moon next to the desktop map', async () => {
    const [tile] = createBoard('moon_board', ['m05']);
    const mapSelection = new MapSelection();
    const wrapper = createWrapper(['03', 'm05'], mapSelection);
    mapSelection.select('03');
    await dismiss(wrapper);

    tile.click();
    await dismiss(wrapper);
    expect(isAvailable(tile)).is.true;

    tile.click();
    await accept(wrapper);

    expect(saved).deep.eq([{type: 'space', spaceId: 'm05'}]);
  });
});
