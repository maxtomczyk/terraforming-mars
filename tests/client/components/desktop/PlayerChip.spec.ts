import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import PlayerChip from '@/client/components/desktop/PlayerChip.vue';
import {ActionLabel} from '@/client/components/overview/ActionLabel';
import PlayerTimer from '@/client/components/overview/PlayerTimer.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {PLAYER_COLORS} from '@/common/Color';
import pl from '@/locales/pl/ui.json';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import {fakePublicPlayerModel} from '../testHelpers';

describe('PlayerChip', () => {
  useFakeLocalStorage();

  beforeEach(() => {
    PreferencesManager.resetForTest();
  });
  afterEach(() => {
    vi.useRealTimers();
    setTranslationsForTest(undefined);
    global.localStorage.clear();
    PreferencesManager.resetForTest();
  });

  function createWrapper(overrides?: Partial<InstanceType<typeof PlayerChip>['$props']>) {
    return mount(PlayerChip, {
      ...globalConfig,
      props: {
        player: fakePublicPlayerModel({color: 'green', name: 'Ola', terraformRating: 25}),
        actionLabel: 'none',
        isThisPlayer: false,
        isFirstPlayer: false,
        showTimer: true,
        ...overrides,
      },
    });
  }

  it('shows the player', () => {
    const wrapper = createWrapper();

    expect(wrapper.find('[data-test=name]').text()).eq('Ola');
    expect(wrapper.find('[data-test=rating]').text()).eq('25');
    expect(wrapper.find('[data-test=first]').exists()).to.be.false;
    expect(wrapper.attributes('style')).to.contain('--player-green');
    expect(wrapper.attributes('title')).eq('Ola: TR 25');
  });

  it('calls this player you', () => {
    expect(createWrapper({isThisPlayer: true}).find('[data-test=name]').text()).eq('You');
  });

  it('marks the first player', () => {
    const wrapper = createWrapper({isFirstPlayer: true});

    expect(wrapper.find('[data-test=first]').text()).eq('1st');
    expect(wrapper.attributes('title')).eq('Ola: TR 25, first player');
  });

  const runs: ReadonlyArray<{label: ActionLabel, deciding: boolean, passed: boolean, title: string}> = [
    {label: 'none', deciding: false, passed: false, title: 'Ola: TR 25'},
    {label: 'next', deciding: false, passed: false, title: 'Ola: TR 25, plays next'},
    {label: 'active', deciding: true, passed: false, title: 'Ola: TR 25, playing'},
    {label: 'drafting', deciding: true, passed: false, title: 'Ola: TR 25, choosing a card'},
    {label: 'researching', deciding: true, passed: false, title: 'Ola: TR 25, researching'},
    {label: 'passed', deciding: false, passed: true, title: 'Ola: TR 25, passed for this generation'},
  ];
  for (const run of runs) {
    it('shows what the player is doing: ' + run.label, () => {
      const wrapper = createWrapper({actionLabel: run.label});

      expect(wrapper.classes('desktop-player--deciding')).eq(run.deciding);
      expect(wrapper.find('[data-test=passed]').exists()).eq(run.passed);
      expect(wrapper.attributes('title')).eq(run.title);
    });
  }

  it('has another shape for every color', () => {
    const shapes = PLAYER_COLORS.map((color) => {
      return createWrapper({player: fakePublicPlayerModel({color})}).find('path').attributes('d');
    });

    expect(shapes).does.not.include('');
    expect(new Set(shapes).size).eq(PLAYER_COLORS.length);
  });

  it('runs the clock only while the timer runs', async () => {
    vi.useFakeTimers({now: 0});
    // Labelled as active all along, because the label must not matter.
    const timer = {sumElapsed: 60_000, startedAt: 0, running: false};
    const wrapper = createWrapper({player: fakePublicPlayerModel({timer}), actionLabel: 'active'});
    const clock = () => wrapper.findComponent(PlayerTimer).text();

    await vi.advanceTimersByTimeAsync(5000);
    expect(clock()).eq('01:00');

    await wrapper.setProps({player: fakePublicPlayerModel({timer: {...timer, startedAt: 5000, running: true}})});
    await vi.advanceTimersByTimeAsync(3000);
    expect(clock()).eq('01:03');

    await wrapper.setProps({player: fakePublicPlayerModel({timer: {...timer, sumElapsed: 63_000}})});
    await vi.advanceTimersByTimeAsync(3000);
    expect(clock()).eq('01:03');
  });

  it('marks a passed player without a clock', () => {
    const wrapper = createWrapper({showTimer: false, actionLabel: 'passed'});

    expect(wrapper.findComponent(PlayerTimer).exists()).to.be.false;
    expect(wrapper.find('[data-test=passed]').exists()).to.be.true;
  });

  it('emits select on click', async () => {
    const wrapper = createWrapper();

    await wrapper.trigger('click');

    expect(wrapper.emitted('select')).to.have.length(1);
  });

  it('is translated', () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest({...pl, 'TR': 'WT', '1st': '1.'});
    const wrapper = createWrapper({isThisPlayer: true, isFirstPlayer: true, actionLabel: 'passed'});

    expect(wrapper.find('[data-test=name]').text()).eq('Ty');
    expect(wrapper.attributes('title')).eq('Ty: WT 25, pierwszy gracz, pas w tym pokoleniu');
  });
});
