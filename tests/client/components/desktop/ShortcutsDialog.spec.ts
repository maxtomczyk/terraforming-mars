import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {PanelTab} from '@/client/components/desktop/PanelTab';
import ShortcutsDialog from '@/client/components/desktop/ShortcutsDialog.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import plUi from '@/locales/pl/ui.json';
import {useFakeDialog} from '../FakeDialog';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';

describe('ShortcutsDialog', () => {
  useFakeDialog();
  useFakeLocalStorage();

  beforeEach(() => {
    PreferencesManager.resetForTest();
    setTranslationsForTest(undefined);
  });
  afterEach(() => {
    global.localStorage.clear();
    PreferencesManager.resetForTest();
    setTranslationsForTest(undefined);
  });

  const ALL_TABS: ReadonlyArray<PanelTab> = ['now', 'cards', 'actions', 'colonies', 'politics', 'goals', 'players'];

  function createWrapper(tabs = ALL_TABS) {
    return mount(ShortcutsDialog, {...globalConfig, props: {tabs}});
  }

  for (const run of [
    {tabs: ALL_TABS, expected: ['A', 'S', 'D', 'F', '1–7', '?', 'Esc']},
    {tabs: ['now', 'cards', 'actions', 'goals', 'players'], expected: ['A', 'S', 'D', '1–5', '?', 'Esc']},
  ] as const) {
    it('lists the keys that work in the game ' + JSON.stringify(run), () => {
      expect(createWrapper(run.tabs).findAll('kbd').map((key) => key.text())).deep.eq(run.expected);
    });
  }

  it('is translated', () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest(plUi);
    const wrapper = createWrapper();

    expect(wrapper.find('h2').text()).eq('Skróty klawiszowe');
    expect(wrapper.findAll('dd').map((label) => label.text())).deep.eq([
      'Przejdź do mapy',
      'Otwórz panel Gracze',
      'Przejdź do kart w ręce',
      'Otwórz panel Kolonie',
      'Otwórz panel, w kolejności przycisków',
      'Pokaż tę pomoc',
      'Zamknij okno',
    ]);
  });

  it('opens and closes', async () => {
    const wrapper = createWrapper();
    const dialog = wrapper.find('dialog').element;

    wrapper.vm.show();
    expect(dialog.open).to.be.true;

    await wrapper.find('[data-test=close-shortcuts]').trigger('click');
    expect(dialog.open).to.be.false;
  });
});
