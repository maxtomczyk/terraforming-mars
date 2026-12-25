import {flushPromises, mount} from '@vue/test-utils';
import {expect} from 'chai';
import {readdirSync, readFileSync} from 'fs';
import {afterEach, vi} from 'vitest';
import {allColonyNames, getColonyOrThrow} from '@/client/colonies/ClientColonyManifest';
import PlayerInputFactory from '@/client/components/PlayerInputFactory.vue';
import ColoniesPanel from '@/client/components/desktop/ColoniesPanel.vue';
import DesktopHome from '@/client/components/desktop/DesktopHome.vue';
import GoalsPanel from '@/client/components/desktop/GoalsPanel.vue';
import PoliticsPanel from '@/client/components/desktop/PoliticsPanel.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {allGlobalEventNames} from '@/client/turmoil/ClientGlobalEventManifest';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {MAX_COLONY_TRACK_POSITION} from '@/common/constants';
import {awardNames} from '@/common/ma/AwardName';
import {milestoneNames} from '@/common/ma/MilestoneName';
import {ColonyModel} from '@/common/models/ColonyModel';
import {GameModel} from '@/common/models/GameModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {range} from '@/common/utils/utils';
import {useFakeDialog} from '../FakeDialog';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import buying from './fixtures/buying.json';
import ownTurn from './fixtures/own-turn.json';
import placement from './fixtures/placement.json';
import rivalsTurn from './fixtures/rivals-turn.json';
import {toSpectator} from './toSpectator';

const DIRECTORY = 'src/locales/pl/';

describe('Polish on the desktop screen', () => {
  useFakeLocalStorage();
  useFakeDialog();

  /** Every entry of the Polish files, in the order in which the build reads them. */
  const entries = readdirSync(DIRECTORY).flatMap((file) =>
    Object.entries<string>(JSON.parse(readFileSync(DIRECTORY + file, 'utf8'))));

  let reported: Set<string>;

  beforeEach(() => {
    PreferencesManager.resetForTest();
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest(Object.fromEntries(entries));
    reported = new Set();
    vi.spyOn(console, 'log').mockImplementation((message) => {
      const text = /please translate: "(.*)"$/s.exec(String(message))?.[1];
      if (text !== undefined) {
        reported.add(text);
      }
    });
    vi.stubGlobal('fetch', async () => ({ok: true, json: async () => []}));
    // jsdom has none of these.
    vi.stubGlobal('matchMedia', () => ({matches: false}));
    vi.stubGlobal('ResizeObserver', class {
      public observe() {}
      public disconnect() {}
    });
    Element.prototype.scrollIntoView = () => {};
  });

  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    setTranslationsForTest(undefined);
    global.localStorage.clear();
    PreferencesManager.resetForTest();
  });

  function createWrapper(playerView: unknown) {
    return mount(DesktopHome, {
      ...globalConfig,
      global: {
        ...globalConfig.global,
        components: {PlayerInputFactory},
        mocks: {
          componentsVisibility: {},
          getVisibilityState: () => true,
          setVisibilityState: () => {},
          isServerSideRequestInProgress: false,
          updatePlayer: async () => false,
        },
      },
      props: {playerView: structuredClone(playerView) as PlayerViewModel},
      attachTo: document.body,
    });
  }

  /** Opens every tab with all its sections, the windows of the menu, and every card in the hand. */
  async function lookAround(wrapper: ReturnType<typeof createWrapper>) {
    const click = async (selector: string) => {
      await wrapper.find(selector).trigger('click');
      await flushPromises();
    };
    for (const tab of wrapper.findAll('nav button')) {
      await click(`nav [data-test=${tab.attributes('data-test')}]`);
      for (const section of wrapper.findAll('[data-test=content] [data-test^=section-]')) {
        await click(`[data-test=content] [data-test=${section.attributes('data-test')}]`);
      }
    }
    for (const card of wrapper.findAll('.desktop-hand-card')) {
      await card.trigger('click');
      await flushPromises();
    }
    await click('[data-test=open-parameters]');
    await click('[data-test=open-setup]');
    await click('[data-test=close-window]');
    await click('[data-test=open-language]');
  }

  // The build stops at each of these. An empty translation means that the text is the same in Polish.
  it('has only entries that the build accepts', () => {
    const phrases = entries.map(([phrase]) => phrase);

    expect(entries.filter(([phrase, text]) => phrase.trim() === text.trim())).is.empty;
    expect(phrases.filter((phrase, index) => phrases.indexOf(phrase) !== index)).is.empty;
  });

  for (const run of [
    {name: 'own turn', fixture: ownTurn},
    {name: 'rival\'s turn', fixture: rivalsTurn},
    {name: 'placement', fixture: placement},
    {name: 'buying cards', fixture: buying},
    {name: 'spectator', fixture: toSpectator(rivalsTurn)},
  ]) {
    it('has no text without a translation: ' + run.name, async () => {
      await lookAround(createWrapper(run.fixture));

      expect(Array.from(reported)).is.empty;
    });
  }

  /** The recorded turn of this player, with other contents in the game. */
  function viewOf(game: Partial<GameModel>): PlayerViewModel {
    const playerView = structuredClone(ownTurn) as unknown as PlayerViewModel;
    return {...playerView, game: {...playerView.game, ...game}};
  }

  it('has no text without a translation for any milestone or award', () => {
    const {milestones, awards} = viewOf({}).game;

    mount(GoalsPanel, {
      ...globalConfig,
      props: {
        playerView: viewOf({
          milestones: milestoneNames.map((name) => ({...milestones[0], name})),
          awards: awardNames.map((name) => ({...awards[0], name})),
        }),
      },
    });

    expect(Array.from(reported)).is.empty;
  });

  it('has no text without a translation for any colony, wherever its marker is', async () => {
    const coloniesAt = (position: number) => Array.from(allColonyNames(), (name): ColonyModel => ({
      name,
      trackPosition: Math.min(position, getColonyOrThrow(name).trade.quantity.length - 1),
      colonies: [],
      isActive: true,
      visitors: [],
    }));
    const wrapper = mount(ColoniesPanel, {...globalConfig, props: {playerView: viewOf({colonies: coloniesAt(0)})}});

    for (const position of range(MAX_COLONY_TRACK_POSITION + 1)) {
      await wrapper.setProps({playerView: viewOf({colonies: coloniesAt(position)})});
    }

    expect(Array.from(reported)).is.empty;
  });

  it('has no text without a translation for any global event', async () => {
    const {turmoil} = viewOf({}).game;
    if (turmoil === undefined) {
      throw new Error('The recorded game has Turmoil');
    }
    const wrapper = mount(PoliticsPanel, {...globalConfig, props: {playerView: viewOf({}), turmoil}});

    for (const name of allGlobalEventNames()) {
      await wrapper.setProps({turmoil: {...turmoil, current: name, coming: name}});
    }

    expect(Array.from(reported)).is.empty;
  });
});
