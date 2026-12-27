import {expect} from 'chai';
import {afterEach, beforeEach, vi} from 'vitest';
import {BoardScene} from '@/client/components/desktop/map3d/BoardScene';
import {BoardState, View} from '@/client/components/desktop/map3d/vendor/board3d/board3d.js';

describe('BoardScene', () => {
  const VIEW = {x: 458, y: 368, scale: 34};
  let container: HTMLElement;

  beforeEach(() => {
    vi.useFakeTimers({toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'setTimeout', 'clearTimeout']});
    container = document.createElement('div');
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  function state(terraform = 0): BoardState {
    return {spaces: [{id: '03', row: 0, col: 0}, {id: '04', row: 0, col: 1}, {id: '08', row: 1, col: 1}], terraform};
  }

  function createScene() {
    const board = {
      update: vi.fn(),
      setHighlight: vi.fn(),
      pick: vi.fn((): string | null => null),
      project: vi.fn(() => ({x: 1, y: 2})),
      setView: vi.fn(),
      moveView: vi.fn(),
      settle: vi.fn(),
      copyPicture: vi.fn(() => true),
      setCloudCanvas: vi.fn(),
      shown: VIEW as View | undefined,
      dispose: vi.fn(),
    };
    const events = {onReady: vi.fn(), onPlaced: vi.fn(), onFailed: vi.fn()};
    const animation = {setEnabled: vi.fn(), setMotion: vi.fn(), placeClouds: vi.fn(), paintClouds: vi.fn(), hold: vi.fn(), release: vi.fn(), dispose: vi.fn()};
    let finish = () => {};
    let show = () => {};
    let setClouds: (canvas: HTMLCanvasElement | undefined) => void = () => {};
    const scene = new BoardScene(container, events, (_, onShow, onFinished) => {
      show = onShow;
      finish = onFinished;
      return board;
    }, (_, onClouds) => {
      setClouds = onClouds;
      return animation;
    });
    return {board, animation, events, scene, setClouds, finish: () => finish(), show: () => show()};
  }

  function createBuiltScene() {
    const result = createScene();
    result.scene.setView(VIEW);
    result.scene.setState(state());
    vi.runAllTimers();
    return result;
  }

  it('builds once, when it knows what to show and where', () => {
    const {board, events, scene} = createScene();
    scene.setState(state());
    vi.runAllTimers();
    expect(board.update.mock.calls).is.empty;

    scene.setView(VIEW);
    expect(board.update.mock.calls).is.empty;
    vi.runAllTimers();

    expect(board.update.mock.calls).deep.eq([[state()]]);
    expect(events.onPlaced.mock.calls[0][0].size).eq(3);
    expect(events.onReady.mock.calls).has.length(1);
  });

  it('builds again only when the board looks different', () => {
    const {board, events, scene} = createBuiltScene();

    scene.setState(state());
    vi.runAllTimers();
    expect(board.update.mock.calls).has.length(1);

    // Two changes before the next frame need only one build.
    scene.setState(state(.5));
    scene.setState(state(1));
    vi.runAllTimers();
    expect(board.update.mock.calls.map(([{terraform}]) => terraform)).deep.eq([0, 1]);
    expect(events.onReady.mock.calls).has.length(1);
  });

  it('moves the board without a new build', () => {
    const {board, events, scene} = createBuiltScene();
    scene.setView({...VIEW});
    scene.setView({...VIEW, scale: 40});
    vi.runAllTimers();

    expect(board.setView.mock.calls).has.length(2);
    expect(board.update.mock.calls).has.length(1);
    expect(events.onPlaced.mock.calls).has.length(2);
  });

  it('moves the picture at once, and draws it again when the player is done', () => {
    const {board, animation, events, scene} = createBuiltScene();
    scene.moveView({...VIEW, scale: 50});
    vi.advanceTimersByTime(299);
    scene.moveView({...VIEW, scale: 60});
    vi.advanceTimersByTime(299);
    expect(board.moveView.mock.calls.map(([{scale}]) => scale)).deep.eq([50, 60]);
    expect(events.onPlaced.mock.calls).has.length(3);
    expect(board.settle.mock.calls).is.empty;

    vi.advanceTimersByTime(1);
    expect(board.settle.mock.calls).has.length(1);
    expect(board.update.mock.calls).has.length(1);
    expect(board.setView.mock.calls).has.length(1);
    expect(animation.hold.mock.calls).has.length(3);
  });

  it('fills the sides with the whole board while the player zooms out', () => {
    const {board, scene, show} = createBuiltScene();
    const still = container.querySelector('canvas');
    scene.moveView({...VIEW, scale: 68});
    // The picture on screen is that of the whole board.
    expect(still?.style.display).eq('none');

    vi.runAllTimers();
    board.shown = {...VIEW, scale: 68};
    show();
    board.copyPicture.mockReturnValue(false);
    scene.moveView({x: 400, y: 300, scale: 51});
    expect(still?.style.display).eq('block');
    expect(still?.style.transform).eq('translate(-287px, -252px) scale(1.5)');

    vi.runAllTimers();
    show();
    expect(still?.style.display).eq('none');
  });

  it('does not draw while the player holds the board', () => {
    const {board, scene} = createBuiltScene();
    scene.moveView({...VIEW, scale: 50}, true);
    vi.advanceTimersByTime(5000);
    expect(board.settle.mock.calls).is.empty;

    scene.moveView({...VIEW, scale: 50});
    vi.runAllTimers();
    scene.moveView({...VIEW, scale: 50});
    vi.runAllTimers();
    expect(board.settle.mock.calls).has.length(1);
  });

  it('forgets a move when the window changes', () => {
    const {board, scene} = createBuiltScene();
    scene.moveView({...VIEW, scale: 50});
    scene.setView({...VIEW, scale: 40});
    vi.runAllTimers();
    expect(board.settle.mock.calls).is.empty;
    expect(board.setView.mock.lastCall).deep.eq([{...VIEW, scale: 40}]);
  });

  it('marks spaces only when they change', () => {
    const {board, scene} = createBuiltScene();
    scene.setHighlight([]);
    scene.setHighlight(['03', '04']);
    scene.setHighlight(['03', '04']);
    scene.setHighlight([]);

    expect(board.setHighlight.mock.calls).deep.eq([[['03', '04']], [[]]]);
  });

  it('moves the water and the smoke only above a finished picture', () => {
    const {animation, scene, finish} = createBuiltScene();
    scene.setAnimated(true);
    expect(animation.setEnabled.mock.calls).deep.eq([[true]]);
    expect(animation.hold.mock.calls).has.length(1);
    expect(animation.setMotion.mock.calls).has.length(1);
    expect(animation.release.mock.calls).is.empty;

    finish();
    expect(animation.release.mock.calls).has.length(1);

    scene.setState(state(.5));
    vi.runAllTimers();
    expect(animation.hold.mock.calls).has.length(2);
  });

  it('moves the water and the smoke along with the board', () => {
    const {animation, scene} = createBuiltScene();
    scene.setView({...VIEW, scale: 40});
    expect(animation.setMotion.mock.calls).has.length(2);
    expect(animation.hold.mock.calls).has.length(1);
  });

  it('keeps the clouds on the picture, wherever it is', () => {
    const {board, animation, scene, setClouds, show} = createBuiltScene();
    const canvas = document.createElement('canvas');
    setClouds(canvas);
    expect(board.setCloudCanvas.mock.calls).deep.eq([[canvas, .6]]);

    const zoomed = {...VIEW, scale: 68};
    scene.moveView(zoomed);
    expect(animation.placeClouds.mock.lastCall).deep.eq([VIEW, zoomed]);
    expect(animation.paintClouds.mock.calls).deep.eq([[container.querySelector('canvas')]]);

    board.shown = zoomed;
    show();
    expect(animation.placeClouds.mock.lastCall).deep.eq([zoomed, zoomed]);
  });

  it('has no space outside the board', () => {
    const {board, scene} = createBuiltScene();
    expect(scene.pick(1, 2)).is.undefined;

    board.pick.mockReturnValue('03');
    expect(scene.pick(1, 2)).eq('03');
  });

  it('says when the board cannot be built', () => {
    const {board, events, scene} = createScene();
    board.update.mockImplementation(() => {
      throw new Error('Unknown tile');
    });
    scene.setView(VIEW);
    scene.setState(state());
    vi.runAllTimers();

    expect(events.onFailed.mock.calls).has.length(1);
    expect(events.onReady.mock.calls).is.empty;
  });

  it('says when the graphics card is gone, but not after it is removed', () => {
    const canvas = container.appendChild(document.createElement('canvas'));
    vi.spyOn(canvas, 'getContext').mockReturnValue(null);
    const {board, animation, events, scene} = createBuiltScene();
    canvas.dispatchEvent(new Event('webglcontextlost'));
    expect(events.onFailed.mock.calls).has.length(1);

    scene.dispose();
    canvas.dispatchEvent(new Event('webglcontextlost'));
    expect(events.onFailed.mock.calls).has.length(1);
    expect(board.dispose.mock.calls).has.length(1);
    expect(animation.dispose.mock.calls).has.length(1);
  });

  it('does not build after it is removed, and gives its context back', () => {
    const loseContext = vi.fn();
    const canvas = container.appendChild(document.createElement('canvas'));
    vi.spyOn(canvas, 'getContext').mockReturnValue({getExtension: () => ({loseContext})} as unknown as WebGL2RenderingContext);
    const {board, scene} = createScene();
    scene.setView(VIEW);
    scene.setState(state());
    scene.dispose();
    vi.runAllTimers();

    expect(board.update.mock.calls).is.empty;
    expect(loseContext.mock.calls).has.length(1);
  });
});
