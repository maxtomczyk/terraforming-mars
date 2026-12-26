import {expect} from 'chai';
import {PerspectiveCamera, Vector3} from 'three';
import {MapProjection} from '@/client/components/desktop/map3d/MapProjection';

const COLUMN_WIDTH = 69.3;
const ROW_HEIGHT = 60;

const BOARDS = [
  {name: 'standard', mapHeight: 652, lengths: [5, 6, 7, 8, 9, 8, 7, 6, 5]},
  {name: 'Amazonis Planitia', mapHeight: 790.6, lengths: [6, 7, 8, 9, 10, 11, 10, 9, 8, 7, 6]},
];

describe('MapProjection', () => {
  /** The middle of every space, relative to the middle of the planet, as in `BoardLayout`. */
  function spacesOf({lengths}: typeof BOARDS[number]) {
    return lengths.flatMap((length, row) => Array.from({length}, (_, i) => ({
      x: (i - (length - 1) / 2) * COLUMN_WIDTH,
      y: (row - (lengths.length - 1) / 2) * ROW_HEIGHT,
    })));
  }

  for (const board of BOARDS) {
    it(`keeps every space of the ${board.name} map on the planet of the flat map`, () => {
      const projection = MapProjection.forMapHeight(board.mapHeight);

      for (const {x, y} of spacesOf(board)) {
        const place = projection.place(x, y);
        const distance = Math.hypot(place.x - board.mapHeight / 2, place.y - board.mapHeight / 2);
        expect(distance, `${x}, ${y}`).is.lessThan(projection.radius);
      }
    });

    it(`turns every space of the ${board.name} map to the viewer`, () => {
      const projection = MapProjection.forMapHeight(board.mapHeight);

      for (const {x, y} of spacesOf(board)) {
        expect(projection.facing(x, y), `${x}, ${y}`).is.greaterThan(.6);
        expect(projection.place(x, y).upright, `${x}, ${y}`).is.within(.65, 1.15);
      }
    });

    // Otherwise, clicks would not hit what the player sees.
    it(`agrees with the camera on the ${board.name} map`, () => {
      const projection = MapProjection.forMapHeight(board.mapHeight);
      const {position, target, fieldOfView} = projection.camera;
      const camera = new PerspectiveCamera(fieldOfView, 1, 1, 10_000);
      camera.position.set(...position);
      camera.lookAt(...target);
      camera.updateMatrixWorld();

      const {left, top, size} = projection.canvas;
      for (const {x, y} of spacesOf(board)) {
        const onCanvas = new Vector3(...projection.surface(x, y, 7)).project(camera);
        const place = projection.place(x, y, 7);
        expect(place.x, `${x}, ${y}`).closeTo(left + (onCanvas.x + 1) / 2 * size, .001);
        expect(place.y, `${x}, ${y}`).closeTo(top + (1 - onCanvas.y) / 2 * size, .001);
      }
    });
  }

  it('shows the front larger than the back', () => {
    const projection = MapProjection.forMapHeight(652);

    expect(projection.place(0, 240).upright).is.greaterThan(projection.place(0, 0).upright);
    expect(projection.place(0, 0).upright).is.greaterThan(projection.place(0, -240).upright);
  });

  it('has a closed outline, from the middle of the board to the bottom', () => {
    const profile = MapProjection.forMapHeight(652).profile();

    expect(profile[0]).deep.eq({r: 0, y: 0, flat: 0});
    expect(profile[profile.length - 1].r).closeTo(0, .001);
    for (const [index, point] of profile.slice(1).entries()) {
      expect(point.y).is.lessThan(profile[index].y);
      expect(point.flat).is.greaterThan(profile[index].flat);
    }
  });
});
