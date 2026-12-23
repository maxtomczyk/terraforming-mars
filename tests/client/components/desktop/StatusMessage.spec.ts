import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import StatusMessage from '@/client/components/desktop/StatusMessage.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {Message} from '@/common/logs/Message';
import plUi from '@/locales/pl/ui.json';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';

describe('StatusMessage', () => {
  useFakeLocalStorage();

  beforeEach(() => {
    vi.useFakeTimers();
    PreferencesManager.resetForTest();
    setTranslationsForTest(undefined);
  });
  afterEach(() => {
    vi.useRealTimers();
    global.localStorage.clear();
    PreferencesManager.resetForTest();
    setTranslationsForTest(undefined);
  });

  function createWrapper(props: {prompt?: string | Message, event?: Message}) {
    return mount(StatusMessage, {...globalConfig, props});
  }

  async function textAfter(wrapper: ReturnType<typeof createWrapper>, ms: number): Promise<string> {
    vi.advanceTimersByTime(ms);
    await wrapper.vm.$nextTick();
    return wrapper.text();
  }

  function event(message: string): Message {
    return {message, data: []};
  }

  it('is an empty live region without a message', () => {
    const wrapper = createWrapper({});

    expect(wrapper.attributes('role')).eq('status');
    expect(wrapper.find('[data-test=message]').exists()).to.be.false;
  });

  it('keeps the prompt until it is answered', async () => {
    const wrapper = createWrapper({prompt: 'Select space for city tile'});
    expect(await textAfter(wrapper, 60_000)).eq('Select space for city tile');

    await wrapper.setProps({prompt: undefined});
    expect(wrapper.text()).eq('');
  });

  it('removes an event after 3.5 s', async () => {
    const wrapper = createWrapper({event: event('New ocean')});

    expect(await textAfter(wrapper, 3499)).eq('New ocean');
    expect(await textAfter(wrapper, 1)).eq('');
  });

  it('gives every event its full time, even with the same text', async () => {
    const wrapper = createWrapper({event: event('New ocean')});
    await textAfter(wrapper, 3000);

    await wrapper.setProps({event: event('New ocean')});

    expect(await textAfter(wrapper, 3499)).eq('New ocean');
    expect(await textAfter(wrapper, 1)).eq('');
  });

  it('covers an event with the prompt', async () => {
    const wrapper = createWrapper({prompt: 'Select space for city tile', event: event('New ocean')});
    expect(await textAfter(wrapper, 3500)).eq('Select space for city tile');

    await wrapper.setProps({prompt: undefined});
    expect(wrapper.text()).eq('');
  });

  it('translates', () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest(plUi);

    expect(createWrapper({prompt: 'Select space for ocean'}).text()).eq('Wybierz pole dla oceanu');
  });
});
