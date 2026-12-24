import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import ParameterBar from '@/client/components/desktop/ParameterBar.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {AresData} from '@/common/ares/AresData';
import {GameModel} from '@/common/models/GameModel';
import iconography from '@/locales/pl/help_iconography.json';
import cards from '@/locales/pl/UI_cards.json';
import ui from '@/locales/pl/ui.json';
import {pressEscape, useFakeDialog} from '../FakeDialog';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import {fakeGameModel, fakeGameOptionsModel} from '../testHelpers';

const ARES_DATA: AresData = {
  includeHazards: true,
  hazardData: {
    erosionOceanCount: {threshold: 3, available: true},
    removeDustStormsOceanCount: {threshold: 6, available: true},
    severeErosionTemperature: {threshold: -4, available: true},
    severeDustStormOxygen: {threshold: 5, available: true},
  },
  milestoneResults: [],
};
const START = {temperature: -14, oxygenLevel: 5, oceans: 4, venusScaleLevel: 8};
const MAXIMUM = {temperature: 8, oxygenLevel: 14, oceans: 9, venusScaleLevel: 30};

describe('ParameterBar', () => {
  useFakeLocalStorage();
  useFakeDialog();

  beforeEach(() => {
    PreferencesManager.resetForTest();
  });
  afterEach(() => {
    setTranslationsForTest(undefined);
    global.localStorage.clear();
    PreferencesManager.resetForTest();
    vi.restoreAllMocks();
  });

  function fakeGame(values: Partial<GameModel>, venus = true) {
    const gameOptions = fakeGameOptionsModel();
    gameOptions.expansions.venus = venus;
    return fakeGameModel({...values, gameOptions});
  }

  function createWrapper(game: GameModel) {
    return mount(ParameterBar, {
      ...globalConfig,
      props: {game},
      // Focus works only inside the document.
      attachTo: document.body,
    });
  }

  type Wrapper = ReturnType<typeof createWrapper>;

  function captions(wrapper: Wrapper): Array<string> {
    return wrapper.findAll('[data-test=caption]').map((caption) => caption.text());
  }

  it('shows the values and the next bonuses', () => {
    const wrapper = createWrapper(fakeGame(START));

    expect(wrapper.findAll('[data-test=open-parameters] [data-test=value]').map((value) => value.text()))
      .deep.eq(['−14°C', '5%', '4 of 9', '8%']);
    expect(captions(wrapper))
      .deep.eq(['At 0°C: new ocean', 'At 8%: temperature +2°C', 'Left: 5', 'At 16%: 1 TR']);
  });

  it('keeps each full name together with its value, so that they can wrap', () => {
    const texts = createWrapper(fakeGame(START)).findAll('[data-test=open-parameters] .desktop-parameter-text');

    expect(texts.map((text) => text.find('[data-test=name]').text())).deep.eq(['Temperature', 'Oxygen', 'Oceans', 'Venus']);
    expect(texts.map((text) => text.find('[data-test=value]').text())).deep.eq(['−14°C', '5%', '4 of 9', '8%']);
  });

  it('shows the steps', () => {
    const temperature = createWrapper(fakeGame(START)).find('[data-test=temperature]');

    const track = temperature.find<HTMLElement>('[data-test=track]').element.style;
    expect(track.getPropertyValue('--n')).eq('19');
    expect(track.getPropertyValue('--v')).eq('8');
    expect(temperature.find<HTMLElement>('[data-test=next-step]').element.style.getPropertyValue('--k')).eq('14');
  });

  it('has no Venus without the expansion', () => {
    const wrapper = createWrapper(fakeGame(START, /* venus= */ false));

    expect(captions(wrapper)).to.have.length(3);
    expect(wrapper.find('[data-test=venus]').exists()).to.be.false;
  });

  it('has no next bonus at the maximum', () => {
    const wrapper = createWrapper(fakeGame(MAXIMUM));

    expect(captions(wrapper)).deep.eq(['Maximum reached', 'Maximum reached', 'Maximum reached', 'Maximum reached']);
    expect(wrapper.find('[data-test=next-step]').exists()).to.be.false;
  });

  it('passes the Ares hazards to the window only', () => {
    const wrapper = createWrapper(fakeGame({...START, aresData: ARES_DATA}));

    expect(wrapper.findAll('dialog [data-test=hazard]')).to.have.length(4);
    expect(wrapper.find('[data-test=open-parameters]').html())
      .eq(createWrapper(fakeGame(START)).find('[data-test=open-parameters]').html());
  });

  it('has no Ares hazards without the expansion', () => {
    expect(createWrapper(fakeGame(START)).find('[data-test=hazards]').exists()).to.be.false;
  });

  it('follows the game', async () => {
    const wrapper = createWrapper(fakeGame(START));

    await wrapper.setProps({game: fakeGame({...START, temperature: 0})});

    expect(wrapper.find('[data-test=temperature] [data-test=value]').text()).eq('0°C');
    expect(captions(wrapper)[0]).eq('Maximum: 8°C');
  });

  for (const run of [
    {name: '×', close: (wrapper: Wrapper) => wrapper.find<HTMLElement>('[data-test=close-parameters]').element.click()},
    {name: 'Escape', close: (wrapper: Wrapper) => pressEscape(wrapper.find('dialog').element)},
  ]) {
    it('opens the window, and gets the focus back from ' + run.name, async () => {
      const wrapper = createWrapper(fakeGame(START));
      const button = wrapper.find('[data-test=open-parameters]');
      const dialog = wrapper.find('dialog').element;
      expect(dialog.open).to.be.false;

      await button.trigger('click');
      expect(dialog.open).to.be.true;
      wrapper.find<HTMLElement>('[data-test=close-parameters]').element.focus();
      expect(document.activeElement === button.element).to.be.false;

      run.close(wrapper);
      expect(dialog.open).to.be.false;
      expect(document.activeElement === button.element).to.be.true;
    });
  }

  it('is translated', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest({...iconography, ...cards, ...ui});

    const wrapper = createWrapper(fakeGame({...START, aresData: ARES_DATA}));

    expect(wrapper.find('[data-test=hazards] h3').text()).eq('Zagrożenia Ares');
    expect(captions(wrapper))
      .deep.eq(['Przy 0°C: nowy ocean', 'Przy 8%: temperatura +2°C', 'Zostało: 5', 'Przy 16%: 1 WT']);
    // Reports of missing translations.
    expect(log.mock.calls).deep.eq([]);
  });
});
