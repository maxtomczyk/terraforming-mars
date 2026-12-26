import {expect} from 'chai';
import {Place} from '@/client/components/desktop/map3d/BoardAdapter';
import {BoardMotion} from '@/client/components/desktop/map3d/BoardMotion';
import {Space3D, TileId} from '@/client/components/desktop/map3d/vendor/board3d/board3d.js';
import {SpaceId} from '@/common/Types';

describe('BoardMotion', () => {
  /** A side of a hex is 40 px wide, 30 px deep and 20 px high. */
  function motionOf(...tiles: ReadonlyArray<TileId | undefined>): BoardMotion {
    const spaces: ReadonlyArray<Space3D> = tiles.map((tile, col) => ({id: `0${col + 3}`, row: 0, col, tile}));
    const places = new Map(spaces.map(({id, col}): [SpaceId, Place] => [
      id as SpaceId, {x: 100 + 70 * col, y: 200, matrix: [1, 0, 0, .75]},
    ]));
    return new BoardMotion(spaces, places, (id) => ({x: places.get(id as SpaceId)?.x ?? 0, y: 180}));
  }

  for (const run of [
    {tile: undefined, expected: []},
    {tile: 'GREENERY', expected: []},
    {tile: 'CITY', expected: []},
    {tile: 'OCEAN', expected: ['glint']},
    {tile: 'LAVA_FLOWS', expected: ['steam']},
    {tile: 'INDUSTRIAL_CENTER', expected: ['steam']},
    {tile: 'CRASHLANDING', expected: ['soot']},
  ] as const) {
    it('moves what fits the tile ' + JSON.stringify(run), () => {
      const motion = motionOf(run.tile);
      expect(Array.from(new Set(motion.sprites(5000).map(({picture}) => picture)))).deep.eq(run.expected);
      expect(motion.area === undefined).eq(run.expected.length === 0);
    });
  }

  it('starts from the still board, and then appears slowly', () => {
    const motion = motionOf('OCEAN', 'LAVA_FLOWS');
    const strongest = (time: number) => Math.max(...motion.sprites(time).map(({opacity}) => opacity));

    expect(strongest(0)).eq(0);
    expect(strongest(100)).is.greaterThan(0);
    expect(strongest(100)).is.lessThan(.05);
    expect(strongest(5000)).is.greaterThan(.3);
  });

  it('looks the same at the same time', () => {
    expect(motionOf('OCEAN', 'LAVA_FLOWS').sprites(1234)).deep.eq(motionOf('OCEAN', 'LAVA_FLOWS').sprites(1234));
  });

  it('stays inside its area', () => {
    const motion = motionOf('LAVA_FLOWS', 'OCEAN', 'INDUSTRIAL_CENTER', 'MOHOLE_AREA', 'MAN_MADE_VOLCANO', 'DEIMOS_DOWN');
    const {x: left, y: top, width, height} = motion.area ?? {x: 0, y: 0, width: 0, height: 0};
    for (let time = 0; time < 20_000; time += 170) {
      for (const sprite of motion.sprites(time)) {
        expect(sprite.x - sprite.width / 2).is.at.least(left);
        expect(sprite.x + sprite.width / 2).is.at.most(left + width);
        expect(sprite.y - sprite.height / 2).is.at.least(top);
        expect(sprite.y + sprite.height / 2).is.at.most(top + height);
      }
    }
  });
});
