import {expect} from 'chai';
import {MapSelection} from '@/client/components/desktop/MapSelection';
import {SpaceId} from '@/common/Types';

describe('MapSelection', () => {
  let selection: MapSelection;
  let chosen: Array<SpaceId>;

  beforeEach(() => {
    selection = new MapSelection();
    chosen = [];
  });

  it('has nothing to choose at first', () => {
    selection.select('03');

    expect(selection.spaces).is.undefined;
    expect(selection.selected).is.undefined;
    expect(selection.title).is.undefined;
  });

  it('has the title of the prompt until the offer is withdrawn', () => {
    const withdraw = selection.offer(['03'], () => {}, 'Select space for city tile');
    selection.select('03');
    expect(selection.title).eq('Select space for city tile');

    withdraw();
    expect(selection.title).is.undefined;
  });

  it('passes on every choice', () => {
    selection.offer(['03', '04'], (spaceId) => chosen.push(spaceId));
    expect([...selection.spaces ?? []]).deep.eq(['03', '04']);

    selection.select('04');
    expect(selection.selected).eq('04');

    selection.select('03');
    expect(selection.selected).eq('03');
    expect(chosen).deep.eq(['04', '03']);
  });

  it('ignores a space that is not on offer', () => {
    selection.offer(['03'], (spaceId) => chosen.push(spaceId));

    selection.select('05');

    expect(selection.selected).is.undefined;
    expect(chosen).is.empty;
  });

  it('is empty after the offer is withdrawn', () => {
    const withdraw = selection.offer(['03'], (spaceId) => chosen.push(spaceId));
    selection.select('03');

    withdraw();
    selection.select('03');

    expect(selection.spaces).is.undefined;
    expect(selection.selected).is.undefined;
    expect(chosen).deep.eq(['03']);
  });

  it('replaces an earlier offer, which can no longer withdraw', () => {
    const withdraw = selection.offer(['03'], () => chosen.push('03'));
    selection.select('03');

    selection.offer(['04'], (spaceId) => chosen.push(spaceId));
    expect(selection.selected).is.undefined;
    withdraw();
    selection.select('04');

    expect([...selection.spaces ?? []]).deep.eq(['04']);
    expect(chosen).deep.eq(['03', '04']);
  });
});
