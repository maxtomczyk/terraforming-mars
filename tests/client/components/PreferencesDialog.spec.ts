import {mount, VueWrapper, DOMWrapper} from '@vue/test-utils';
import {expect} from 'chai';
import PreferencesDialog from '@/client/components/PreferencesDialog.vue';
import {Preference, PreferencesManager} from '@/client/utils/PreferencesManager';
import {globalConfig} from './getLocalVue';
import {useFakeLocalStorage} from './FakeLocalStorage';

describe('PreferencesDialog', () => {
  useFakeLocalStorage();
  const preferencesManager = PreferencesManager.INSTANCE;

  function getDataTest(wrapper: VueWrapper, field: Preference): DOMWrapper<Element> {
    return wrapper.find(`[data-test=${field}]`);
  }

  function getCheckbox(wrapper: VueWrapper, field: Preference): HTMLInputElement {
    return getDataTest(wrapper, field).element as HTMLInputElement;
  }

  it('defaults properly set', () => {
    preferencesManager.set('learner_mode', true);
    preferencesManager.set('hide_awards_and_milestones', false);

    const wrapper = mount(PreferencesDialog, {
      ...globalConfig,
      props: {preferencesManager},
    });

    expect(preferencesManager.values().hide_awards_and_milestones).is.false;
    expect(getCheckbox(wrapper, 'hide_awards_and_milestones').checked).is.false;

    expect(getCheckbox(wrapper, 'learner_mode').checked).is.true;
    expect(preferencesManager.values().learner_mode).is.true;
  });

  it('toggling sets the underlying preferences', async () => {
    const wrapper = mount(PreferencesDialog, {
      ...globalConfig,
      props: {preferencesManager},
    });

    expect(preferencesManager.values().hide_awards_and_milestones).is.false;

    const cbWrapper = getDataTest(wrapper, 'hide_awards_and_milestones');
    const cb = getCheckbox(wrapper, 'hide_awards_and_milestones');
    cb.checked = true;
    cbWrapper.trigger('change');
    await wrapper.vm.$nextTick();

    expect(preferencesManager.values().hide_awards_and_milestones).is.true;
  });

  it('remembers the desktop game screen after a reload', async () => {
    const wrapper = mount(PreferencesDialog, {
      ...globalConfig,
      props: {preferencesManager},
    });
    expect(getCheckbox(wrapper, 'desktop_ui').checked).is.true;

    try {
      await getDataTest(wrapper, 'desktop_ui').setValue(true);
      PreferencesManager.resetForTest();

      const reloaded = mount(PreferencesDialog, {
        ...globalConfig,
        props: {preferencesManager: PreferencesManager.INSTANCE},
      });
      expect(getCheckbox(reloaded, 'desktop_ui').checked).is.true;
    } finally {
      preferencesManager.set('desktop_ui', true);
      PreferencesManager.resetForTest();
    }
  });

  it('turns off the desktop animations', async () => {
    const wrapper = mount(PreferencesDialog, {
      ...globalConfig,
      props: {preferencesManager},
    });
    expect(getCheckbox(wrapper, 'desktop_animations').checked).is.true;

    try {
      await getDataTest(wrapper, 'desktop_animations').setValue(false);

      expect(preferencesManager.values().desktop_animations).is.false;
    } finally {
      preferencesManager.set('desktop_animations', true);
    }
  });

  it('turns on the 3D map', async () => {
    const wrapper = mount(PreferencesDialog, {
      ...globalConfig,
      props: {preferencesManager},
    });
    expect(getCheckbox(wrapper, 'map_3d').checked).is.false;

    try {
      await getDataTest(wrapper, 'map_3d').setValue(true);

      expect(preferencesManager.values().map_3d).is.true;
    } finally {
      preferencesManager.set('map_3d', false);
    }
  });

  it('marks the page with the class the stylesheet uses for a preference that is on', () => {
    const target = document.createElement('div');
    target.id = 'ts-preferences-target';
    document.body.appendChild(target);
    preferencesManager.set('small_cards', true);
    try {
      mount(PreferencesDialog, {
        ...globalConfig,
        props: {preferencesManager},
      });

      expect(target.classList.contains('preferences-small-cards')).is.true;
    } finally {
      target.remove();
      preferencesManager.set('small_cards', false);
    }
  });
});
