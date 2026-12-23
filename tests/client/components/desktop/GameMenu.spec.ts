import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import BugReportDialog from '@/client/components/BugReportDialog.vue';
import InfoPanel from '@/client/components/InfoPanel.vue';
import LanguageSelectionDialog from '@/client/components/LanguageSelectionDialog.vue';
import PreferencesDialog from '@/client/components/PreferencesDialog.vue';
import GameMenu from '@/client/components/desktop/GameMenu.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import ownTurn from './fixtures/own-turn.json';

describe('GameMenu', () => {
  useFakeLocalStorage();

  // jsdom has no modal dialogs.
  const DIALOG_METHODS = {
    showModal(this: HTMLDialogElement) {
      this.open = true;
    },
    close(this: HTMLDialogElement) {
      this.open = false;
      this.dispatchEvent(new Event('close'));
    },
  };

  beforeEach(() => {
    PreferencesManager.resetForTest();
    Object.assign(HTMLDialogElement.prototype, DIALOG_METHODS);
  });
  afterEach(() => {
    for (const name of Object.keys(DIALOG_METHODS)) {
      Reflect.deleteProperty(HTMLDialogElement.prototype, name);
    }
    setTranslationsForTest(undefined);
    global.localStorage.clear();
    PreferencesManager.resetForTest();
  });

  function createWrapper() {
    return mount(GameMenu, {
      ...globalConfig,
      props: {playerView: ownTurn as unknown as PlayerViewModel},
      // Focus works only inside the document.
      attachTo: document.body,
    });
  }

  type Wrapper = ReturnType<typeof createWrapper>;

  function isMenuOpen(wrapper: Wrapper): boolean {
    const visible = wrapper.find<HTMLElement>('[data-test=menu-items]').element.style.display !== 'none';
    expect(wrapper.find('[data-test=menu]').attributes('aria-expanded')).eq(String(visible));
    return visible;
  }

  function dialog(wrapper: Wrapper): HTMLDialogElement {
    return wrapper.find<HTMLDialogElement>('.desktop-window').element;
  }

  async function open(wrapper: Wrapper, name: string) {
    await wrapper.find('[data-test=menu]').trigger('click');
    await wrapper.find(`[data-test=open-${name}]`).trigger('click');
    await wrapper.vm.$nextTick();
  }

  it('opens and closes', async () => {
    const wrapper = createWrapper();
    const button = wrapper.find('[data-test=menu]');
    expect(isMenuOpen(wrapper)).to.be.false;

    await button.trigger('click');
    expect(isMenuOpen(wrapper)).to.be.true;
    await button.trigger('click');
    expect(isMenuOpen(wrapper)).to.be.false;

    await button.trigger('click');
    document.body.click();
    await wrapper.vm.$nextTick();
    expect(isMenuOpen(wrapper)).to.be.false;

    await button.trigger('click');
    await wrapper.find('[data-test=open-language]').trigger('keydown', {key: 'Escape'});
    expect(isMenuOpen(wrapper)).to.be.false;
    expect(document.activeElement === button.element).to.be.true;
  });

  it('links to the help and the spectator page', () => {
    const wrapper = createWrapper();

    for (const [name, href] of [['help', 'help'], ['spectator', '/spectator?id=' + ownTurn.game.spectatorId]]) {
      const link = wrapper.find(`[data-test=${name}]`);
      expect(link.attributes('href')).eq(href);
      expect(link.attributes('target')).eq('_blank');
    }
  });

  it('shows the legal notice', () => {
    expect(createWrapper().find('[data-test=menu-items]').text()).to.contain('Not affiliated with FryxGames');
  });

  for (const run of [
    {name: 'preferences', title: 'Player Settings', component: PreferencesDialog},
    {name: 'language', title: 'Language', component: LanguageSelectionDialog},
    {name: 'setup', title: 'Game Setup Details', component: InfoPanel},
  ]) {
    it('opens a window: ' + run.name, async () => {
      const wrapper = createWrapper();

      await open(wrapper, run.name);

      expect(isMenuOpen(wrapper)).to.be.false;
      expect(dialog(wrapper).open).to.be.true;
      expect(wrapper.find('.desktop-window h2').text()).eq(run.title);
      const visible = [PreferencesDialog, LanguageSelectionDialog, InfoPanel].filter((component) => {
        const content = wrapper.findComponent(component);
        return content.exists() && (content.element as HTMLElement).style.display !== 'none';
      });
      expect(visible).deep.eq([run.component]);
      // The browser returns focus to this element when the window closes.
      expect(document.activeElement === wrapper.find('[data-test=menu]').element).to.be.true;

      await wrapper.find('[data-test=close-window]').trigger('click');
      expect(dialog(wrapper).open).to.be.false;
    });
  }

  for (const run of [
    {name: 'preferences', button: '.preferences-panel-actions .btn'},
    {name: 'setup', button: '.info-panel-actions .btn'},
  ]) {
    it('closes the window with its own button: ' + run.name, async () => {
      const wrapper = createWrapper();
      await open(wrapper, run.name);

      await wrapper.find(run.button).trigger('click');

      expect(dialog(wrapper).open).to.be.false;
    });
  }

  it('closes only the innermost popup of the game setup with Escape', async () => {
    const wrapper = createWrapper();
    await open(wrapper, 'setup');
    await wrapper.findAll('.info-panel-actions .btn')[1].trigger('click');
    expect(wrapper.find('.popup-outer').exists()).to.be.true;

    const pressEscape = async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}));
      const cancel = new Event('cancel', {cancelable: true});
      if (dialog(wrapper).open && dialog(wrapper).dispatchEvent(cancel)) {
        dialog(wrapper).close();
      }
      await wrapper.vm.$nextTick();
    };

    await pressEscape();
    expect(wrapper.find('.popup-outer').exists()).to.be.false;
    expect(dialog(wrapper).open).to.be.true;

    await pressEscape();
    expect(dialog(wrapper).open).to.be.false;
  });

  it('lets Escape close the other windows', async () => {
    const wrapper = createWrapper();
    await open(wrapper, 'language');

    expect(dialog(wrapper).dispatchEvent(new Event('cancel', {cancelable: true}))).to.be.true;
  });

  it('opens the bug report', async () => {
    const wrapper = createWrapper();

    await open(wrapper, 'bug');

    // The preferences have a bug report too, inside the closed window.
    const reports = wrapper.findAllComponents(BugReportDialog).filter((report) => (report.element as HTMLDialogElement).open);
    expect(reports).to.have.length(1);
    expect(reports[0].element.closest('.desktop-window')).to.be.null;
    expect(dialog(wrapper).open).to.be.false;

    (reports[0].element as HTMLDialogElement).close();
    await wrapper.vm.$nextTick();
    expect(reports[0].exists()).to.be.false;
  });

  it('applies the preferences to the page before the menu is opened', () => {
    const target = document.createElement('div');
    target.id = 'ts-preferences-target';
    document.body.appendChild(target);
    PreferencesManager.INSTANCE.set('small_cards', true);
    try {
      createWrapper();

      expect(target.classList.contains('preferences-small-cards')).to.be.true;
    } finally {
      target.remove();
    }
  });

  it('does not undo preferences changed elsewhere', async () => {
    const wrapper = createWrapper();
    PreferencesManager.INSTANCE.set('hide_hand', true);

    await open(wrapper, 'preferences');
    await wrapper.find('[data-test=small_cards]').setValue(true);

    expect(PreferencesManager.INSTANCE.values().small_cards).to.be.true;
    expect(PreferencesManager.INSTANCE.values().hide_hand).to.be.true;
  });

  it('is translated', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest({'Game menu': 'Menu gry', 'Language': 'Język'});
    const wrapper = createWrapper();

    await open(wrapper, 'language');

    expect(wrapper.find('[data-test=menu]').attributes('aria-label')).eq('Menu gry');
    expect(wrapper.find('.desktop-window h2').text()).eq('Język');
    vi.restoreAllMocks();
  });
});
