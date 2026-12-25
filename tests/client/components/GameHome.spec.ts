import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import GameHome from '@/client/components/GameHome.vue';
import {SimpleGameModel} from '@/common/models/SimpleGameModel';
import {Phase} from '@/common/Phase';
import {globalConfig} from './getLocalVue';
import {fakeGameOptionsModel} from './testHelpers';
import {asComplete} from './utils/models';

describe('GameHome', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(document, 'execCommand');
  });

  function createWrapper() {
    return mount(GameHome, {
      ...globalConfig,
      props: {
        game: asComplete<SimpleGameModel>({
          activePlayer: 'blue',
          id: 'game-id-123',
          phase: Phase.ACTION,
          players: [{color: 'blue', id: 'p-blue', name: 'Ola'}, {color: 'red', id: 'p-red', name: 'Marek'}],
          spectatorId: 'spectator-id-123',
          gameOptions: fakeGameOptionsModel(),
          lastSoloGeneration: 14,
          expectedPurgeTimeMs: 0,
        }),
      },
    });
  }

  it('lists the players in turn order, with their links', () => {
    const rows = createWrapper().findAll('[data-test=player]');

    expect(rows.map((row) => [row.find('.turn-order').text(), row.find('a').text(), row.find('a').attributes('href')])).deep.eq([
      ['1st', 'Ola', 'player?id=p-blue'],
      ['2nd', 'Marek', 'player?id=p-red'],
    ]);
  });

  it('has the link of the spectator, the game id and the settings', () => {
    const wrapper = createWrapper();

    expect(wrapper.find('[data-test=spectator] a').attributes('href')).eq('spectator?id=spectator-id-123');
    expect(wrapper.find('.game-home-id').text()).includes('game-id-123');
    expect(wrapper.findComponent({name: 'GameSetupDetail'}).exists()).is.true;
  });

  it('copies the link of one player and says so for a while', async () => {
    const copied: Array<string | undefined> = [];
    document.execCommand = () => {
      copied.push(document.querySelector<HTMLInputElement>('body > input')?.value);
      return true;
    };
    const wrapper = createWrapper();
    const labels = () => wrapper.findAll('button').map((button) => button.text());
    expect(labels()).deep.eq(['copy', 'copy', 'copy']);

    await wrapper.findAll('button')[1].trigger('click');

    expect(copied).has.length(1);
    expect(copied[0]).matches(/player\?id=p-red$/);
    expect(labels()).deep.eq(['copy', 'Copied!', 'copy']);

    vi.advanceTimersByTime(3000);
    await wrapper.vm.$nextTick();
    expect(labels()).deep.eq(['copy', 'copy', 'copy']);
  });

  for (const run of [
    {width: 390, expected: {phone: true, inPanel: false}},
    {width: 760, expected: {phone: false, inPanel: true}},
  ]) {
    it(`has one heading at ${run.width}px`, () => {
      vi.stubGlobal('innerWidth', run.width);
      const wrapper = createWrapper();

      expect(wrapper.classes('game-home-container--phone')).eq(run.expected.phone);
      expect(wrapper.findAll('h1').map((heading) => heading.text())).deep.eq(['Invite players']);
      expect(wrapper.find('.game-home-invite h1').exists()).eq(run.expected.inPanel);
    });
  }
});
