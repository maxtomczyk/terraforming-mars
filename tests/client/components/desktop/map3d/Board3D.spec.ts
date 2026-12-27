import {expect} from 'chai';
import {Layers, MeshPhysicalMaterial, MeshStandardMaterial, PerspectiveCamera, PMREMGenerator, type Mesh, type Scene} from 'three';
import {afterAll, beforeAll, vi} from 'vitest';
import {BoardLayout} from '@/client/components/desktop/BoardLayout';
import {BoardAdapter} from '@/client/components/desktop/map3d/BoardAdapter';
import {BoardCamera} from '@/client/components/desktop/map3d/BoardCamera';
import {Board3D, toCells} from '@/client/components/desktop/map3d/vendor/board3d/board3d.js';
import {buildScene, CLOUD_LAYER} from '@/client/components/desktop/map3d/vendor/board3d/scene.js';
import {SpaceModel} from '@/common/models/SpaceModel';
import amazonis from '../fixtures/amazonis.json';
import ownTurn from '../fixtures/own-turn.json';

/** The vendored module, as far as it works without WebGL. */
describe('Board3D', () => {
  const REGION = {x: 195, y: 100, width: 698, height: 513};
  const BOARDS = [
    {name: 'the standard map', spaces: ownTurn.game.spaces, map: {width: 792, height: 652}},
    {name: 'Amazonis Planitia', spaces: amazonis.spaces, map: {width: 930.6, height: 790.6}},
  ].map(({name, spaces, map}) => ({
    name, map, spaces: new BoardLayout(spaces as Array<SpaceModel>).fields.map(({space}) => space),
  }));
  type Built = {scene: Scene, cells: Array<{id: string, x: number, z: number}>, frame: (x: number, z: number, h: number) => {p: Array<number>}};
  const built = new Map<string, Built>();

  beforeAll(() => {
    const context: object = new Proxy({}, {
      get: (_, key) => key === 'createRadialGradient' ? () => ({addColorStop: () => {}}) : () => {},
      set: () => true,
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as CanvasRenderingContext2D);
    vi.spyOn(PMREMGenerator.prototype, 'fromScene').mockReturnValue({texture: null, dispose: () => {}} as unknown as ReturnType<PMREMGenerator['fromScene']>);
    for (const {name, spaces} of BOARDS) {
      built.set(name, buildScene({
        cells: toCells(BoardAdapter.state(spaces, 1, true, () => '#fff').spaces),
        terraform: 1,
        cityStage: 3,
        quality: {samples: 1, shadowMap: 64, terrainRings: 4, terrainSegments: 8, tileDetail: 2, foliageDetail: 0},
        cache: new Map(),
        used: new Set(),
      }) as Built);
    }
  }, 30_000);
  afterAll(() => {
    vi.restoreAllMocks();
  });

  function createBoard(name: string, view: {x: number, y: number, scale: number}): Board3D {
    // The constructor needs WebGL, but neither `pick` nor `project` does.
    return Object.assign(Object.create(Board3D.prototype), {
      built: built.get(name),
      container: {getBoundingClientRect: () => ({left: 0, top: 0, width: 1440, height: 624})},
      camera: new PerspectiveCamera(20, 1, 1, 200),
      width: 1440, height: 624, W: 1440, H: 624, dpr: 1, view,
    });
  }

  for (const {name, spaces, map} of BOARDS) {
    for (const run of [
      {zoom: 1, right: 0, down: 0},
      {zoom: 3, right: 0, down: 0},
      {zoom: 3, right: 9999, down: 9999},
      {zoom: 3, right: -9999, down: 9999},
      {zoom: 3, right: 9999, down: -9999},
      {zoom: 3, right: -9999, down: -9999},
    ]) {
      it(`finds every space at its middle and near its corners on ${name} ${JSON.stringify(run)}`, () => {
        const view = BoardAdapter.view(REGION, map, BoardAdapter.rowLengths(spaces).length);
        const camera = new BoardCamera();
        camera.setBase(REGION, {x: view.x + REGION.x, y: view.y + REGION.y, scale: view.scale}, BoardAdapter.extent(BoardAdapter.rowLengths(spaces).length));
        camera.zoomBy(run.zoom, {x: 500, y: 400});
        camera.panBy(run.right, run.down);
        const board = createBoard(name, camera.view);
        const cells = built.get(name)?.cells ?? [];
        expect(cells).has.length(spaces.length);
        for (const {id, x, z} of cells) {
          const middle = board.project(id, 0);
          expect(board.pick(middle?.x ?? 0, middle?.y ?? 0), id).eq(id);
          for (let corner = 0; corner < 6; corner++) {
            // `project` knows only the middles, so this moves the middle of a cell for a moment.
            const angle = (corner + .5) * Math.PI / 3;
            const near = {id: 'near', x: x + .95 * Math.cos(angle), z: z + .95 * Math.sin(angle)};
            cells.push(near);
            const point = board.project('near', 0);
            cells.pop();
            expect(board.pick(point?.x ?? 0, point?.y ?? 0), `${id} corner ${corner}`).eq(id);
          }
        }
      });
    }
  }

  it('has a layer of clouds beside the board that stays still', () => {
    const {scene} = built.get('the standard map') ?? {};
    const clouds: Array<Mesh> = [];
    scene?.traverse((object) => {
      const mesh = object as Mesh;
      if (mesh.isMesh && (mesh.material as MeshStandardMaterial).customProgramCacheKey?.() === 'clouds') {
        clouds.push(mesh);
      }
    });
    expect(clouds).has.length(1);
    const {color} = clouds[0].geometry.attributes;
    // The first ring of points is in the middle of the board, and the last one is far away.
    expect(color.getW(0)).eq(0);
    expect(color.getW(color.count - 1)).is.greaterThan(.5);
    expect((clouds[0].material as MeshPhysicalMaterial).transparent).is.true;
  });

  it('can draw the clouds alone, in the same light', () => {
    const {scene} = built.get('the standard map') ?? {};
    const only = new Layers();
    only.set(CLOUD_LAYER);
    const kinds: Array<string> = [];
    scene?.traverse((object) => {
      if (object.layers.test(only)) {
        kinds.push(object.type);
      }
    });
    expect(kinds.sort()).deep.eq(['DirectionalLight', 'DirectionalLight', 'Mesh']);
  });
});
