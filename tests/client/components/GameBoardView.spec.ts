import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from './getLocalVue';
import Awards from '@/client/components/Awards.vue';
import Board from '@/client/components/Board.vue';
import GameBoardView from '@/client/components/GameBoardView.vue';
import Milestones from '@/client/components/Milestones.vue';
import Turmoil from '@/client/components/turmoil/Turmoil.vue';
import {GameModel} from '@/common/models/GameModel';
import {fakeGameModel, fakePublicPlayerModel} from './testHelpers';

describe('GameBoardView', () => {
  it('mounts without errors', () => {
    const wrapper = shallowMount(GameBoardView, {
      ...globalConfig,
      props: {
        game: fakeGameModel(),
        tileView: 'show',
        players: [],
      },
    });
    expect(wrapper.exists()).to.be.true;
  });

  for (const run of [
    {boardsOnly: undefined, expected: true},
    {boardsOnly: false, expected: true},
    {boardsOnly: true, expected: false},
  ]) {
    it('shows Turmoil, milestones and awards unless boardsOnly ' + JSON.stringify(run), () => {
      const wrapper = shallowMount(GameBoardView, {
        ...globalConfig,
        props: {
          game: {...fakeGameModel(), turmoil: {} as GameModel['turmoil']},
          tileView: 'show',
          players: [fakePublicPlayerModel(), fakePublicPlayerModel()],
          boardsOnly: run.boardsOnly,
        },
      });

      expect(wrapper.findComponent(Board).exists()).to.be.true;
      for (const component of [Turmoil, Milestones, Awards]) {
        expect(wrapper.findComponent(component).exists()).eq(run.expected);
      }
    });
  }

  it('can have another map of Mars', () => {
    const wrapper = shallowMount(GameBoardView, {
      ...globalConfig,
      props: {game: fakeGameModel(), tileView: 'show', players: []},
      slots: {mars: '<i class="other-map"></i>'},
    });

    expect(wrapper.find('.other-map').exists()).to.be.true;
    expect(wrapper.findComponent(Board).exists()).to.be.false;
  });
});
