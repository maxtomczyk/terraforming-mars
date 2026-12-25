import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import SearchForLifeDialog from '@/client/components/desktop/SearchForLifeDialog.vue';
import {lastSearchForLife} from '@/client/components/desktop/SearchForLifeResult';
import {CardName} from '@/common/cards/CardName';
import {LogMessage} from '@/common/logs/LogMessage';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {LogMessageType} from '@/common/logs/LogMessageType';
import {useFakeDialog} from '../FakeDialog';
import {globalConfig} from '../getLocalVue';

describe('SearchForLifeDialog', () => {
  useFakeDialog();

  function message(text: string, player: string, card?: CardName): LogMessage {
    const data = [{type: LogMessageDataType.PLAYER, value: player}];
    if (card !== undefined) {
      data.push({type: LogMessageDataType.CARD, value: card});
    }
    return new LogMessage(LogMessageType.DEFAULT, text, data as LogMessage['data']);
  }

  const used = (player: string, card: CardName) => message('${0} used ${1} action', player, card);
  const revealed = (player: string, card: CardName) => message('${0} revealed and discarded ${1}', player, card);
  const found = (player: string) => message('${0} found life!', player);

  for (const run of [
    {
      name: 'found',
      log: [used('blue', CardName.SEARCH_FOR_LIFE), revealed('blue', CardName.ANTS), found('blue')],
      expected: {index: 1, revealed: CardName.ANTS, found: true},
    },
    {
      name: 'not found after an earlier find',
      log: [
        used('blue', CardName.SEARCH_FOR_LIFE), revealed('blue', CardName.ANTS), found('blue'),
        used('blue', CardName.SEARCH_FOR_LIFE), revealed('blue', CardName.MINE),
      ],
      expected: {index: 4, revealed: CardName.MINE, found: false},
    },
    {
      name: 'a rival',
      log: [used('red', CardName.SEARCH_FOR_LIFE), revealed('red', CardName.ANTS), found('red')],
      expected: undefined,
    },
    {
      name: 'another card that reveals',
      log: [used('blue', CardName.ASTEROID_DEFLECTION_SYSTEM), revealed('blue', CardName.ANTS)],
      expected: undefined,
    },
  ]) {
    it('reads the last search from the log: ' + run.name, () => {
      expect(lastSearchForLife(run.log, 'blue')).deep.eq(run.expected);
    });
  }

  for (const run of [
    {found: true, expected: 'Life found! The card gets a science resource.'},
    {found: false, expected: 'No life found.'},
  ]) {
    it('shows the outcome and the revealed card, found: ' + run.found, async () => {
      const wrapper = mount(SearchForLifeDialog, {...globalConfig, props: {result: {index: 1, revealed: CardName.ANTS, found: run.found}}});

      expect(wrapper.find('dialog').element.open).is.true;
      expect(wrapper.find('[data-test=outcome]').text()).eq(run.expected);
      expect(wrapper.find('[data-test=revealed]').text()).eq('Revealed card: Ants');
      expect(wrapper.findAll('img')).has.length(1);

      await wrapper.find('[data-test=close-search]').trigger('click');
      expect(wrapper.emitted('close')).to.have.length(1);
    });
  }
});
