import {flushPromises, mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import {defineComponent, h} from 'vue';
import {GameLogStore} from '@/client/components/desktop/GameLogStore';
import {LogMessage} from '@/common/logs/LogMessage';
import {LogMessageType} from '@/common/logs/LogMessageType';

type PendingRequest = {
  url: string;
  resolve: (response: Response) => void;
  reject: (error: Error) => void;
};

describe('GameLogStore', () => {
  let store: GameLogStore;
  let requests: Array<PendingRequest>;

  beforeEach(() => {
    requests = [];
    vi.stubGlobal('fetch', (url: string, options?: {signal?: AbortSignal}) => new Promise<Response>((resolve, reject) => {
      requests.push({url, resolve, reject});
      options?.signal?.addEventListener('abort', () => reject(new DOMException('cancelled', 'AbortError')));
    }));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    store = new GameLogStore('p-log-reader');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function generations(): Array<string | null> {
    return requests.map(({url}) => new URLSearchParams(url.split('?')[1]).get('generation'));
  }

  async function answer(index: number, ...texts: ReadonlyArray<string>) {
    const messages = texts.map((text) => new LogMessage(LogMessageType.DEFAULT, text, []));
    requests[index].resolve({ok: true, json: async () => messages} as Response);
    await flushPromises();
  }

  function texts(generation: number): Array<string> | undefined {
    return store.get(generation)?.map(({message}) => message);
  }

  it('serves two readers with one request, and both follow it', async () => {
    const reader = defineComponent({render: () => h('p', texts(3)?.join())});
    const now = mount(reader);
    const log = mount(reader);

    store.update(3);
    expect(now.text()).eq('');
    await answer(0, 'a', 'b');

    expect(requests).has.length(1);
    expect(requests[0].url).eq('api/game/logs?id=p-log-reader&generation=3');
    expect(now.text()).eq('a,b');
    expect(log.text()).eq('a,b');
  });

  it('requests the current generation again for every update', async () => {
    store.update(3);
    await answer(0, 'a');
    store.update(3);
    expect(texts(3)).deep.eq(['a']);
    await answer(1, 'a', 'b');

    expect(generations()).deep.eq(['3', '3']);
    expect(texts(3)).deep.eq(['a', 'b']);
  });

  it('makes one more request for all updates during a request', async () => {
    store.update(3);
    store.update(3);
    store.update(3);
    expect(requests).has.length(1);

    await answer(0, 'a');
    await answer(1, 'a', 'b');

    expect(requests).has.length(2);
    expect(texts(3)).deep.eq(['a', 'b']);
  });

  it('keeps the previous generation when a new one starts', async () => {
    store.update(3);
    await answer(0, 'a');
    store.update(4);
    expect(texts(4)).is.undefined;
    await answer(1, 'b');

    expect(texts(3)).deep.eq(['a']);
    expect(texts(4)).deep.eq(['b']);
  });

  it('requests an earlier generation once', async () => {
    store.update(3);
    await answer(0, 'c');
    store.load(1);
    store.load(1);
    await answer(1, 'a');
    store.load(1);

    expect(generations()).deep.eq(['3', '1']);
    expect(texts(1)).deep.eq(['a']);
  });

  it('completes the log of a generation that was not over when it arrived', async () => {
    store.update(3);
    await answer(0, 'a');
    store.update(4);
    await answer(1);
    store.load(3);
    await answer(2, 'a', 'production');

    expect(generations()).deep.eq(['3', '4', '3']);
    expect(texts(3)).deep.eq(['a', 'production']);
  });

  it('leaves the current generation to `update`', () => {
    store.load(1);
    store.update(3);
    store.load(3);

    expect(generations()).deep.eq(['3']);
  });

  it('does not cancel an earlier generation when the game changes', async () => {
    store.update(3);
    await answer(0, 'c');
    store.load(1);
    store.update(3);
    await answer(1, 'a');
    await answer(2, 'c', 'd');

    expect(generations()).deep.eq(['3', '1', '3']);
    expect(texts(1)).deep.eq(['a']);
    expect(texts(3)).deep.eq(['c', 'd']);
  });

  for (const run of [
    {name: 'an error response', fail: (request: PendingRequest) => request.resolve({ok: false, status: 500} as Response)},
    {name: 'an unreachable server', fail: (request: PendingRequest) => request.reject(new Error('offline'))},
  ] as const) {
    it('keeps the log and recovers after ' + run.name, async () => {
      store.update(3);
      await answer(0, 'c');

      store.update(3);
      run.fail(requests[1]);
      await flushPromises();
      expect(texts(3)).deep.eq(['c']);

      store.load(1);
      run.fail(requests[2]);
      await flushPromises();
      expect(texts(1)).is.undefined;

      store.load(1);
      await answer(3, 'a');
      store.update(3);
      await answer(4, 'c', 'd');
      expect(texts(1)).deep.eq(['a']);
      expect(texts(3)).deep.eq(['c', 'd']);
    });
  }
});
