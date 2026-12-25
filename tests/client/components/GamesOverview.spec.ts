import {flushPromises, mount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from './getLocalVue';
import GamesOverview from '@/client/components/GamesOverview.vue';
import {Phase} from '@/common/Phase';

describe('GamesOverview', () => {
  let originalFetch: typeof global.fetch;
  let requests: Array<string>;

  beforeEach(() => {
    originalFetch = global.fetch;
    requests = [];
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  function respond(responses: Record<string, unknown>) {
    global.fetch = ((url: string) => {
      requests.push(url);
      return Promise.resolve({ok: url in responses, json: () => Promise.resolve(responses[url])} as Response);
    }) as typeof global.fetch;
  }

  it('has a title and a link to the start screen', async () => {
    respond({'api/games?serverId=': []});
    const wrapper = mount(GamesOverview, {...globalConfig});
    await flushPromises();

    expect(wrapper.find('h1').text()).eq('Games Overview');
    expect(wrapper.findAll('a').map((a) => [a.text(), a.attributes('href')])).deep.eq([['Terraforming Mars', '.']]);
    expect(wrapper.findAll('li')).is.empty;
  });

  it('loads every game, also when one of them fails', async () => {
    respond({
      'api/games?serverId=': [{gameId: 'g1', participants: []}, {gameId: 'g2', participants: []}],
      'api/game?id=g2': {phase: Phase.ACTION, spectatorId: 's2', players: [{color: 'red', id: 'p2', name: 'Ola'}]},
    });
    const wrapper = mount(GamesOverview, {...globalConfig});
    await flushPromises();

    expect(requests).deep.eq(['api/games?serverId=', 'api/game?id=g1', 'api/game?id=g2']);
    const rows = wrapper.findAll('li');
    expect(rows.map((row) => row.find('.game-overview-status').text())).deep.eq(['Error', 'In progress']);
    expect(rows.map((row) => row.findAll('a').map((a) => a.attributes('href')))).deep.eq([
      ['game?id=g1'],
      ['game?id=g2', 'player?id=p2', 'spectator?id=s2'],
    ]);
  });
});
