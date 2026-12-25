import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from './getLocalVue';
import StartScreen from '@/client/components/StartScreen.vue';
import LanguageIcon from '@/client/components/LanguageIcon.vue';
import LanguageSwitcher from '@/client/components/LanguageSwitcher.vue';
import PreferencesIcon from '@/client/components/PreferencesIcon.vue';
import {DISCORD_INVITE} from '@/common/constants';

describe('StartScreen', () => {
  it('links to all the pages', () => {
    const wrapper = shallowMount(StartScreen, {...globalConfig});
    const links = wrapper.findAll('a').map((a) => [a.text(), a.attributes('href'), a.attributes('target')]);

    expect(links).deep.eq([
      ['New game', 'new-game', undefined],
      ['How to Play', 'https://github.com/terraforming-mars/terraforming-mars/wiki/Rulebooks', '_blank'],
      ['Cards list', 'cards', '_blank'],
      ['Board game', 'https://boardgamegeek.com/boardgame/167791/terraforming-mars', '_blank'],
      ['About us', 'https://github.com/terraforming-mars/terraforming-mars#README', '_blank'],
      ['Whats new?', 'https://github.com/terraforming-mars/terraforming-mars/wiki/Changelog', '_blank'],
      ['Join us on Discord', DISCORD_INVITE, '_blank'],
      ['source code', 'https://github.com/terraforming-mars/terraforming-mars', '_blank'],
    ]);
  });

  it('has the title, the languages, the preferences and the version', () => {
    const wrapper = shallowMount(StartScreen, {...globalConfig});

    expect(wrapper.find('h1').text()).matches(/^TERRAFORMING\s*MARS$/);
    expect(wrapper.findComponent(LanguageSwitcher).exists()).is.true;
    expect(wrapper.findComponent(LanguageIcon).exists()).is.true;
    expect(wrapper.findComponent(PreferencesIcon).exists()).is.true;
    expect(wrapper.find('.start-screen-date').text()).matches(/^deployed: /);
    expect(wrapper.find('.start-screen-version').text()).matches(/^version: /);
  });

  it('uses the width of the device until it is left', () => {
    const viewport = document.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=1260';
    document.head.append(viewport);
    try {
      const wrapper = shallowMount(StartScreen, {...globalConfig});
      expect(viewport.content).contains('width=device-width');

      wrapper.unmount();
      expect(viewport.content).eq('width=1260');
    } finally {
      viewport.remove();
    }
  });
});
