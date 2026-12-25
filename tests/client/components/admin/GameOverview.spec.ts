import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import GameOverview from '@/client/components/admin/GameOverview.vue';
import PlayerShape from '@/client/components/desktop/PlayerShape.vue';
import {SimpleGameModel} from '@/common/models/SimpleGameModel';
import {Phase} from '@/common/Phase';
import {asComplete} from '../utils/models';

describe('GameOverview', () => {
  function mountGame(status: 'loading' | 'error' | 'done', phase?: Phase) {
    const game = phase === undefined ? undefined : asComplete<SimpleGameModel>({
      phase,
      spectatorId: 's-spectator',
      players: [
        {color: 'green', id: 'p-ola', name: 'Ola'},
        {color: 'red', id: 'p-ty', name: 'Ty'},
      ],
    });
    return mount(GameOverview, {...globalConfig, props: {status, game, id: 'g-game'}});
  }

  it('links to the game, its players and the spectator view', () => {
    const wrapper = mountGame('done', Phase.ACTION);

    expect(wrapper.findAll('a').map((a) => [a.text(), a.attributes('href'), a.attributes('target')])).deep.eq([
      ['g-game', 'game?id=g-game', undefined],
      ['Ola', 'player?id=p-ola', 'blank'],
      ['Ty', 'player?id=p-ty', 'blank'],
      ['Spectator', 'spectator?id=s-spectator', 'blank'],
    ]);
    expect(wrapper.findAllComponents(PlayerShape).map((shape) => shape.props('color'))).deep.eq(['green', 'red']);
  });

  for (const [status, phase, text] of [
    ['loading', undefined, 'Loading'],
    ['error', undefined, 'Error'],
    ['done', Phase.RESEARCH, 'In progress'],
    ['done', Phase.END, 'Finished'],
  ] as const) {
    it(`status: ${text}`, () => {
      expect(mountGame(status, phase).find('.game-overview-status').text()).eq(text);
    });
  }

  it('only links to the game until it has loaded', () => {
    expect(mountGame('loading').findAll('a').map((a) => a.attributes('href'))).deep.eq(['game?id=g-game']);
  });

  it('follows the game when its status changes', async () => {
    const wrapper = mountGame('loading');
    await wrapper.setProps({status: 'done', game: asComplete<SimpleGameModel>({phase: Phase.END, players: [], spectatorId: 's-spectator'})});
    expect(wrapper.find('.game-overview-status').text()).eq('Finished');
  });
});
