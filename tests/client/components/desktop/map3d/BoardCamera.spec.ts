import {expect} from 'chai';
import {BoardAdapter} from '@/client/components/desktop/map3d/BoardAdapter';
import {BoardCamera} from '@/client/components/desktop/map3d/BoardCamera';

describe('BoardCamera', () => {
  /** The map in a window of 1440 x 900 px. The container is 1440 x 624 px. */
  const REGION = {x: 195, y: 100, width: 698, height: 513};
  const BOARDS = [
    {name: 'the standard map', base: {x: 458, y: 368, scale: 34}, rows: 9},
    {name: 'Amazonis Planitia', base: baseOf({width: 930.6, height: 790.6}, 11), rows: 11},
  ];
  const [{base: BASE}] = BOARDS;

  function baseOf(map: {width: number, height: number}, rows: number) {
    const {x, y, scale} = BoardAdapter.view(REGION, map, rows);
    return {x: x + REGION.x, y: y + REGION.y, scale};
  }

  function createCamera(base = BASE): BoardCamera {
    const camera = new BoardCamera();
    camera.setBase(REGION, base, BoardAdapter.extent(base === BASE ? 9 : 11));
    return camera;
  }

  /** Where a point of the picture at zoom 1 is now. */
  function screenOf(camera: BoardCamera, x: number, y: number) {
    const {view} = camera;
    const zoom = view.scale / BASE.scale;
    return {x: view.x + (x - BASE.x) * zoom, y: view.y + (y - BASE.y) * zoom};
  }

  it('starts at exactly the approved view', () => {
    const camera = createCamera();
    expect(camera.view).eq(BASE);
    expect(camera.isZoomed).is.false;
  });

  it('zooms to what is below the mouse', () => {
    const camera = createCamera();
    camera.zoomBy(2, {x: 500, y: 400});

    expect(camera.view.scale).eq(68);
    expect(screenOf(camera, 500, 400).x).closeTo(500, 1e-9);
    expect(screenOf(camera, 500, 400).y).closeTo(400, 1e-9);
  });

  it('stays between the whole board and 3 times that', () => {
    const camera = createCamera();
    camera.zoomBy(100, {x: 500, y: 400});
    expect(camera.view.scale).eq(3 * BASE.scale);

    camera.zoomBy(.001, {x: 300, y: 200});
    expect(camera.view).eq(BASE);
  });

  it('does not move at zoom 1', () => {
    const camera = createCamera();
    camera.panBy(300, -200);
    expect(camera.view).eq(BASE);
  });

  it('follows the mouse', () => {
    const camera = createCamera();
    camera.zoomBy(3, {x: 500, y: 400});
    const {x, y} = camera.view;
    camera.panBy(30, -20);
    expect(camera.view.x).closeTo(x + 30, 1e-9);
    expect(camera.view.y).closeTo(y - 20, 1e-9);
  });

  it('goes back to the approved view', () => {
    const camera = createCamera();
    camera.zoomBy(3, {x: 700, y: 500});
    camera.panBy(-1000, 50);
    camera.reset();
    expect(camera.view).eq(BASE);
  });

  for (const {name, base} of BOARDS) {
    for (const zoom of [1.05, 1.3, 2, 3]) {
      for (const [right, down] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1]]) {
        it(`shows neither the sky nor the end of the picture on ${name} ${JSON.stringify({zoom, right, down})}`, () => {
          const camera = createCamera(base);
          camera.zoomBy(zoom, {x: 500, y: 400});
          camera.panBy(right * 9999, down * 9999);

          const {view} = camera;
          const actual = view.scale / base.scale;
          const at = (x: number, y: number) => ({x: view.x + (x - base.x) * actual, y: view.y + (y - base.y) * actual});
          const topLeft = at(REGION.x, REGION.y);
          const bottomRight = at(REGION.x + REGION.width, REGION.y + REGION.height);
          expect(topLeft.x).is.at.most(REGION.x + 1e-6);
          expect(topLeft.y).is.at.most(REGION.y + 1e-6);
          expect(bottomRight.x).is.at.least(REGION.x + REGION.width - 1e-6);
          expect(bottomRight.y).is.at.least(REGION.y + REGION.height - 1e-6);

          const horizonOf = (of: typeof view) => Math.max(...[0, .5, 1].map((part) => BoardCamera.horizon(of, REGION.x + part * REGION.width)));
          // A small zoom can't hide all of the sky yet, but there is less of it than on the approved picture.
          expect(horizonOf(view)).is.at.most(zoom < 1.3 ? horizonOf(base) : REGION.y);
        });
      }
    }

    it('can show every space in full at the largest zoom on ' + name, () => {
      const {rows} = BOARDS.find((board) => board.base === base) ?? BOARDS[0];
      const middle = (rows - 1) / 2;
      for (let row = 0; row < rows; row++) {
        const last = (rows - Math.abs(row - middle) - 1) / 2;
        for (const side of [-1, 1]) {
          const camera = createCamera(base);
          camera.zoomBy(3, {x: 500, y: 400});
          // Close enough: rows further away are smaller on screen, and nearer to the middle.
          const space = () => ({
            x: camera.view.x + side * last * Math.sqrt(3) * camera.view.scale,
            y: camera.view.y + (row - middle) * 1.5 * .75 * camera.view.scale * (row < middle ? .85 : 1.15),
          });
          camera.reveal(space(), 80);
          const {x, y} = space();
          expect(x, `row ${row}`).is.within(REGION.x + 79, REGION.x + REGION.width - 79);
          expect(y, `row ${row}`).is.within(REGION.y + 79, REGION.y + REGION.height - 79);
        }
      }
    });
  }

  it('never loses the board', () => {
    for (const [right, down] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const camera = createCamera();
      camera.zoomBy(3, {x: 500, y: 400});
      camera.panBy(right * 9999, down * 9999);
      const {x, y, scale} = camera.view;
      const middle = {x: REGION.x + REGION.width / 2, y: REGION.y + REGION.height / 2};
      expect(Math.abs(middle.x - x)).is.at.most(7.81 * scale);
      expect(middle.y - y).is.within(-4.33 * scale, 6.68 * scale);
    }
  });

  it('leaves a space alone that is in sight', () => {
    const camera = createCamera();
    camera.zoomBy(2, {x: 500, y: 400});
    const {view} = camera;
    camera.reveal({x: 500, y: 400}, 50);
    expect(camera.view).deep.eq(view);
  });

  it('keeps the zoom and the middle when the window changes', () => {
    const camera = createCamera();
    camera.zoomBy(2, {x: 500, y: 400});
    camera.setBase({x: 195, y: 100, width: 1396, height: 1026}, {x: 721, y: 636, scale: 68}, BoardAdapter.extent(9));

    expect(camera.view.scale).eq(136);
    const before = createCamera();
    before.zoomBy(2, {x: 500, y: 400});
    const sidesOf = (view: typeof BASE, middle: number) => (middle - view.x) / view.scale;
    expect(sidesOf(camera.view, 195 + 698)).closeTo(sidesOf(before.view, 195 + 349), .01);
  });
});
