import {expect} from 'chai';
import {MapZoom} from '@/client/components/desktop/MapZoom';

const MAP = {width: 800, height: 600};

describe('MapZoom', () => {
  it('fits the map in the region', () => {
    expect(MapZoom.fit({width: 400, height: 600}, MAP)).eq(.5);
    expect(MapZoom.fit({width: 1600, height: 300}, MAP)).eq(.5);
  });

  it('stays between the whole map and the largest size', () => {
    expect(MapZoom.clamp(.2)).eq(MapZoom.MIN);
    expect(MapZoom.clamp(2)).eq(2);
    expect(MapZoom.clamp(100)).eq(MapZoom.MAX);
  });

  it('makes a space 44px wide for a finger', () => {
    const fit = .5;
    expect(64 * fit * MapZoom.forTapping(fit)).eq(44);
    // Large enough already, or without a size yet.
    expect(MapZoom.forTapping(1)).eq(1);
    expect(MapZoom.forTapping(0)).eq(1);
  });

  it('scrolls only as far as the map is larger than the region', () => {
    expect(MapZoom.stage({width: 400, height: 500}, MAP, .5)).deep.eq({width: 400, height: 500});
    expect(MapZoom.stage({width: 400, height: 500}, MAP, 1)).deep.eq({width: 800, height: 600});
  });

  it('keeps a point in its place while the scale changes', () => {
    const region = {width: 400, height: 300};
    const target = {x: 100, y: 200};
    const point = MapZoom.pointAt(target, {x: 0, y: 0}, region, MAP, .5);
    expect(point).deep.eq({x: 200, y: 400});

    const scroll = MapZoom.scrollTo(point, target, region, MAP, 1);
    expect(scroll).deep.eq({x: 100, y: 200});
    expect(MapZoom.pointAt(target, scroll, region, MAP, 1)).deep.eq(point);
  });
});
