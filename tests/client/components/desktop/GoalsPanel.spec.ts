import {existsSync} from 'fs';
import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import GoalsPanel from '@/client/components/desktop/GoalsPanel.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {InputResponse} from '@/common/inputs/InputResponse';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {AwardName, awardNames} from '@/common/ma/AwardName';
import {MilestoneName, milestoneNames} from '@/common/ma/MilestoneName';
import {ClaimedMilestoneModel} from '@/common/models/ClaimedMilestoneModel';
import {PlayerInputModel} from '@/common/models/PlayerInputModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import ui from '@/locales/pl/ui.json';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import ownTurn from './fixtures/own-turn.json';
import placement from './fixtures/placement.json';
import rivalsTurn from './fixtures/rivals-turn.json';

const PASS: PlayerInputModel = {type: 'option', title: 'Pass for this generation', buttonLabel: 'Pass'};

function choice(title: PlayerInputModel['title'], names: ReadonlyArray<string>): PlayerInputModel {
  const options = names.map((name): PlayerInputModel => ({type: 'option', title: name, buttonLabel: name}));
  return {type: 'or', title, buttonLabel: 'Confirm', options};
}

function claim(...names: ReadonlyArray<MilestoneName>): PlayerInputModel {
  return choice('Claim a milestone', names);
}

function fund(cost: number, ...names: ReadonlyArray<AwardName>): PlayerInputModel {
  return choice({message: 'Fund an award (${0} M€)', data: [{type: LogMessageDataType.RAW_STRING, value: String(cost)}]}, names);
}

describe('GoalsPanel', () => {
  useFakeLocalStorage();

  beforeEach(() => PreferencesManager.resetForTest());
  afterEach(() => {
    setTranslationsForTest(undefined);
    global.localStorage.clear();
    PreferencesManager.resetForTest();
    vi.restoreAllMocks();
  });

  type Overrides = {
    fixture?: unknown,
    options?: ReadonlyArray<PlayerInputModel>,
    /** The milestones whose requirement this player meets. */
    claimable?: ReadonlyArray<MilestoneName>,
    /** The milestones claimed and the awards funded, by a rival. */
    taken?: ReadonlyArray<MilestoneName | AwardName>,
  };

  /** A recorded game, where this player is yellow. If `options` are given, only they are in the menu. */
  function view({fixture = ownTurn, options, claimable = [], taken = []}: Overrides = {}): PlayerViewModel {
    const playerView = structuredClone(fixture) as PlayerViewModel;
    const {game, thisPlayer, waitingFor} = playerView;
    if (options !== undefined && waitingFor?.type === 'or') {
      waitingFor.options = [...options];
    }
    for (const milestone of game.milestones) {
      const score = milestone.scores.find((score) => score.color === thisPlayer.color);
      if (score !== undefined) {
        score.claimable = claimable.includes(milestone.name);
      }
    }
    for (const goal of [...game.milestones, ...game.awards]) {
      if (taken.includes(goal.name)) {
        goal.playerName = 'player1';
        goal.color = 'blue';
      }
    }
    return playerView;
  }

  function createWrapper(playerView: PlayerViewModel) {
    return mount(GoalsPanel, {...globalConfig, props: {playerView}});
  }

  type Wrapper = ReturnType<typeof createWrapper>;

  const row = (wrapper: Wrapper, name: string) => wrapper.find(`[data-test="${name}"]`);
  const button = (wrapper: Wrapper, name: string) => row(wrapper, name).find('[data-test=button]');
  const facts = (wrapper: Wrapper, section: 'milestones' | 'awards') => row(wrapper, section).find('[data-test=facts]').text();

  /** The names in the labels of the buttons in a section. */
  function buttons(wrapper: Wrapper, section: 'milestones' | 'awards'): Array<string | undefined> {
    return row(wrapper, section).findAll('[data-test=button]').map((button) => button.attributes('aria-label'));
  }

  function responses(wrapper: Wrapper): Array<InputResponse> {
    return (wrapper.emitted<[InputResponse]>('respond') ?? []).map(([response]) => response);
  }

  it('lists milestones and awards under their own headings', () => {
    const wrapper = createWrapper(view());

    const sections = wrapper.findAll('section').map((section) => ({
      heading: section.find('h3').text(),
      labelledBy: section.attributes('aria-labelledby') === section.find('h3').attributes('id'),
      goals: section.findAll('h4').map((title) => title.text()),
    }));
    expect(sections).deep.eq([
      {
        heading: 'Milestones',
        labelledBy: true,
        goals: ['Terraformer', 'Mayor', 'Gardener', 'Builder', 'Planner', 'Hoverlord'],
      },
      {
        heading: 'Awards',
        labelledBy: true,
        goals: ['Landlord', 'Scientist', 'Banker', 'Thermalist', 'Miner', 'Venuphile'],
      },
    ]);
    expect(row(wrapper, 'Mayor').text()).contains('Own 3 city tiles');
    expect(row(wrapper, 'Landlord').text()).contains('Own the most tiles');
  });

  it('shows everyone\'s score, the highest first', () => {
    const playerView = view({claimable: ['Mayor']});
    const wrapper = createWrapper(playerView);

    const scores = (name: string) => row(wrapper, name).findAll('[data-test=score]').map((score) => score.attributes('aria-label'));
    expect(scores('Mayor')).deep.eq(['You: 2, requirement met', 'player1: 1', 'player2: 1', 'player4: 0']);
    expect(scores('Landlord')).deep.eq(['You: 2', 'player1: 1', 'player2: 1', 'player4: 0']);
  });

  it('claims a milestone', async () => {
    const wrapper = createWrapper(view({options: [PASS, claim('Mayor', 'Builder')], claimable: ['Mayor', 'Builder']}));
    expect(buttons(wrapper, 'milestones')).deep.eq(['Mayor: Claim', 'Builder: Claim']);

    await button(wrapper, 'Builder').trigger('click');

    expect(responses(wrapper)).deep.eq([
      {type: 'or', index: 1, response: {type: 'or', index: 1, response: {type: 'option'}}},
    ]);
  });

  it('funds an award', async () => {
    const wrapper = createWrapper(view({options: [fund(14, 'Scientist', 'Banker'), PASS], taken: ['Landlord']}));

    await button(wrapper, 'Banker').trigger('click');

    expect(responses(wrapper)).deep.eq([
      {type: 'or', index: 0, response: {type: 'or', index: 1, response: {type: 'option'}}},
    ]);
  });

  // The menu has no option for what the player can't pay for.
  for (const run of [
    {name: 'too expensive', overrides: {options: [PASS]}, expected: 'Not enough M€'},
    {name: 'a rival\'s turn', overrides: {fixture: rivalsTurn}, expected: 'Not your turn'},
    {name: 'placing a tile', overrides: {fixture: placement}, expected: 'Choose a space on the map first'},
  ]) {
    it('explains why nothing can be claimed or funded: ' + run.name, async () => {
      const wrapper = createWrapper(view({...run.overrides, claimable: ['Mayor']}));

      for (const name of ['Mayor', 'Landlord']) {
        expect(button(wrapper, name).attributes()).includes({disabled: '', title: run.expected});
      }
      expect(buttons(wrapper, 'milestones')).deep.eq(['Mayor: Claim']);
    });
  }

  for (const run of [
    {
      name: 'offered',
      overrides: {options: [claim('Mayor'), fund(16, 'Scientist')], claimable: ['Mayor'], taken: ['Landlord']},
      expected: {milestones: 'Base price: 8 M€ · Left: 3', awards: 'Price: 16 M€ · Left: 2'},
    },
    {
      name: 'free',
      overrides: {options: [fund(0, 'Landlord')]},
      expected: {milestones: 'Base price: 8 M€ · Left: 3', awards: 'Price: 0 M€ · Left: 3'},
    },
    {
      name: 'not offered',
      overrides: {options: [PASS], taken: ['Mayor', 'Landlord', 'Banker']},
      expected: {milestones: 'Base price: 8 M€ · Left: 2', awards: 'Base price: 20 M€ · Left: 1'},
    },
    {
      name: 'none left',
      overrides: {options: [PASS], taken: ['Mayor', 'Builder', 'Planner', 'Landlord', 'Banker', 'Miner']},
      expected: {milestones: 'Left: 0', awards: 'Left: 0'},
    },
  ] satisfies ReadonlyArray<{name: string, overrides: Overrides, expected: unknown}>) {
    it('tells the server\'s price from the base price: ' + run.name, () => {
      const wrapper = createWrapper(view(run.overrides));

      expect(facts(wrapper, 'milestones')).eq(run.expected.milestones + ' · 5 points for each');
      expect(facts(wrapper, 'awards')).eq(run.expected.awards + ' · 5 points for first place, 2 for second');
    });
  }

  it('promises nothing for second place in a game for two', () => {
    const playerView = view();
    playerView.players = playerView.players.slice(0, 2);

    expect(facts(createWrapper(playerView), 'awards')).eq('Price: 8 M€ · Left: 3 · 5 points for first place');
  });

  it('shows who claimed and funded', () => {
    const wrapper = createWrapper(view({taken: ['Mayor', 'Landlord'], claimable: ['Mayor']}));

    const owners = wrapper.findAll('[data-test=owner]').map((owner) => owner.text());
    expect(owners).deep.eq(['Claimed by player1', 'Funded by player1']);
    expect(button(wrapper, 'Mayor').exists()).to.be.false;
    expect(button(wrapper, 'Landlord').exists()).to.be.false;
    expect(button(wrapper, 'Banker').exists()).to.be.true;
  });

  it('offers nothing once three are claimed and three are funded', () => {
    const wrapper = createWrapper(view({
      options: [PASS],
      claimable: ['Terraformer'],
      taken: ['Mayor', 'Builder', 'Planner', 'Landlord', 'Banker', 'Miner'],
    }));

    expect(wrapper.find('[data-test=button]').exists()).to.be.false;
  });

  it('has an image and a description for every goal', () => {
    const playerView = view();
    playerView.game.milestones = milestoneNames.map((name): ClaimedMilestoneModel => ({name, playerName: undefined, color: undefined, scores: []}));
    playerView.game.awards = awardNames.map((name) => ({name, playerName: undefined, color: undefined, scores: []}));

    const images = createWrapper(playerView).findAll('img').map((image) => image.attributes('src') ?? '');

    expect(images).has.length(milestoneNames.length + awardNames.length);
    expect(images.filter((image) => !existsSync(image))).is.empty;
  });

  for (const run of [
    {name: 'Terraformer', turmoil: true, expected: {title: 'Terraformer', image: 'assets/ma/terraformer26.png'}},
    {name: 'Terraformer', turmoil: false, expected: {title: 'Terraformer', image: 'assets/ma/terraformer.png'}},
    {name: 'Builder7', turmoil: true, expected: {title: 'Builder', image: 'assets/ma/builder7.png'}},
  ] as const) {
    it('shows the variant of a milestone: ' + JSON.stringify(run), () => {
      const playerView = view();
      playerView.game.milestones[0].name = run.name;
      if (!run.turmoil) {
        playerView.game.turmoil = undefined;
      }

      const wrapper = createWrapper(playerView);

      expect(row(wrapper, run.name).find('h4').text()).eq(run.expected.title);
      expect(row(wrapper, run.name).find('img').attributes('src')).eq(run.expected.image);
    });
  }

  it('is translated to Polish', () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest(ui);
    const log = vi.spyOn(console, 'log');
    const playerView = view({options: [PASS], claimable: ['Gardener'], taken: ['Mayor', 'Landlord']});
    // Also the name of a milestone, which is translated.
    playerView.game.milestones[1].playerName = 'Builder';

    const wrapper = createWrapper(playerView);

    expect(wrapper.findAll('h3').map((heading) => heading.text())).deep.eq(['Tytuły', 'Nagrody']);
    expect(facts(wrapper, 'milestones')).eq('Cena podstawowa: 8 M€ · Zostało: 2 · 5 punktów za każdy');
    expect(row(wrapper, 'Mayor').find('[data-test=owner]').text()).eq('Zdobyty przez: Builder');
    expect(button(wrapper, 'Gardener').attributes()).includes({'aria-label': 'Ogrodnik: Zdobądź', 'title': 'Za mało M€'});
    expect(button(wrapper, 'Banker').text()).eq('Ufunduj');
    expect(log.mock.calls.filter(([message]) => String(message).includes('please translate'))).is.empty;
  });
});
