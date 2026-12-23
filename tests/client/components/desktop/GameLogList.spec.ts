import {flushPromises, mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import Card from '@/client/components/card/Card.vue';
import GameLogList from '@/client/components/desktop/GameLogList.vue';
import {GameLogStore} from '@/client/components/desktop/GameLogStore';
import {CardName} from '@/common/cards/CardName';
import {LogMessage} from '@/common/logs/LogMessage';
import {LogMessageData} from '@/common/logs/LogMessageData';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {LogMessageType} from '@/common/logs/LogMessageType';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {globalConfig} from '../getLocalVue';
import ownTurn from './fixtures/own-turn.json';

describe('GameLogList', () => {
  /** What the server knows, by generation. A generation that is missing fails. */
  let logs: Record<string, Array<LogMessage>>;
  let requested: Array<string>;
  let log: GameLogStore;

  beforeEach(() => {
    logs = {
      1: [message('first')],
      3: [
        message('older'),
        message('${0} played ${1}', {type: LogMessageDataType.PLAYER, value: 'blue'}, {type: LogMessageDataType.CARD, value: CardName.ANTS}),
        message('tile on ${0}', {type: LogMessageDataType.SPACE, value: '16'}),
      ],
    };
    requested = [];
    vi.stubGlobal('fetch', async (url: string) => {
      const generation = new URLSearchParams(url.split('?')[1]).get('generation') ?? '';
      requested.push(generation);
      return {ok: logs[generation] !== undefined, status: 500, json: async () => logs[generation]};
    });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    log = new GameLogStore('p-log-list');
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function message(text: string, ...data: Array<LogMessageData>): LogMessage {
    return new LogMessage(LogMessageType.DEFAULT, text, data);
  }

  function view(generation = 3): PlayerViewModel {
    const playerView = structuredClone(ownTurn) as unknown as PlayerViewModel;
    playerView.game.generation = generation;
    return playerView;
  }

  async function createWrapper() {
    log.update(3);
    await flushPromises();
    return mount(GameLogList, {...globalConfig, props: {playerView: view(), log}});
  }

  type Wrapper = Awaited<ReturnType<typeof createWrapper>>;

  const texts = (wrapper: Wrapper) => wrapper.findAll('li').map((item) => item.text().replace(/[^\w ]/g, '').replace(/\s+/g, ' ').trim());
  const selected = (wrapper: Wrapper) => wrapper.findAll('[aria-pressed=true]').map((button) => button.text());

  it('shows the current generation, newest first', async () => {
    const wrapper = await createWrapper();

    expect(selected(wrapper)).deep.eq(['3']);
    expect(texts(wrapper)).deep.eq(['tile on ' + ownTurn.game.spaces.find(({id}) => id === '16')?.a9, 'player1 played Ants', 'older']);
  });

  it('shows an earlier generation, and stays there', async () => {
    const wrapper = await createWrapper();

    await wrapper.find('[data-test=generation-1]').trigger('click');
    await flushPromises();
    expect(texts(wrapper)).deep.eq(['first']);
    expect(requested).deep.eq(['3', '1']);

    await wrapper.setProps({playerView: view(4)});
    expect(selected(wrapper)).deep.eq(['1']);
  });

  it('follows the current generation', async () => {
    const wrapper = await createWrapper();
    await wrapper.find('[data-test=generation-1]').trigger('click');
    await wrapper.find('[data-test=generation-3]').trigger('click');

    logs[4] = [message('newest')];
    log.update(4);
    await wrapper.setProps({playerView: view(4)});
    await flushPromises();

    expect(selected(wrapper)).deep.eq(['4']);
    expect(texts(wrapper)).deep.eq(['newest']);
  });

  it('says when a log is missing, and tries again', async () => {
    const wrapper = await createWrapper();
    await wrapper.find('[data-test=generation-2]').trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-test=missing]').text()).eq('The log is not here yet.');

    logs[2] = [message('second')];
    await wrapper.find('[data-test=generation-2]').trigger('click');
    await flushPromises();
    expect(texts(wrapper)).deep.eq(['second']);
  });

  it('shows the cards of a message, also after an update', async () => {
    const wrapper = await createWrapper();
    const cards = () => wrapper.findAllComponents(Card).map((card) => card.props('card').name);

    await wrapper.findAll('li')[1].trigger('click');
    expect(cards()).deep.eq([CardName.ANTS]);

    logs[3] = [...logs[3], message('newest')];
    log.update(3);
    await flushPromises();
    expect(texts(wrapper)[0]).eq('newest');
    expect(cards()).deep.eq([CardName.ANTS]);

    await wrapper.findAll('li')[2].trigger('click');
    expect(cards()).is.empty;
  });

  it('passes on a click on a space', async () => {
    const wrapper = await createWrapper();

    await wrapper.find('.log-space-id').trigger('click');

    expect(wrapper.emitted('spaceClicked')).deep.eq([['16']]);
  });
});
