import {flushPromises, mount} from '@vue/test-utils';
import {expect} from 'chai';
import {readdirSync, readFileSync} from 'fs';
import {afterEach, vi} from 'vitest';
import PlayerInputFactory from '@/client/components/PlayerInputFactory.vue';
import DesktopSetup from '@/client/components/desktop/DesktopSetup.vue';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {CardName} from '@/common/cards/CardName';
import * as titles from '@/common/inputs/SelectInitialCards';
import {CardModel} from '@/common/models/CardModel';
import {PlayerInputModel} from '@/common/models/PlayerInputModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {Phase} from '@/common/Phase';
import {useFakeDialog} from '../FakeDialog';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import ownTurn from './fixtures/own-turn.json';

const DIRECTORY = 'src/locales/pl/';

describe('DesktopSetup', () => {
  useFakeLocalStorage();
  useFakeDialog();

  let scrolledTo: Array<Element>;

  beforeEach(() => {
    PreferencesManager.resetForTest();
    scrolledTo = [];
    Element.prototype.scrollIntoView = function() {
      scrolledTo.push(this);
    };
    vi.stubGlobal('fetch', async () => ({ok: true, json: async () => []}));
    vi.stubGlobal('matchMedia', () => ({matches: false}));
    vi.stubGlobal('ResizeObserver', class {
      public observe() {}
      public disconnect() {}
    });
  });
  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    setTranslationsForTest(undefined);
    global.localStorage.clear();
    PreferencesManager.resetForTest();
  });

  const toCards = (...names: Array<CardName>): Array<CardModel> => names.map((name) => ({name}));

  function toOption(title: string, min: number, max: number, cards: Array<CardModel>) {
    return {type: 'card', title, buttonLabel: 'Save', cards, min, max, showOnlyInLearnerMode: false, selectBlueCardAction: false, showOwner: false, showSelectAll: false};
  }

  const SELECTION = {
    type: 'initialCards',
    title: '',
    buttonLabel: 'Start',
    options: [
      toOption(titles.SELECT_CORPORATION_TITLE, 1, 1, toCards(CardName.ECOLINE, CardName.THARSIS_REPUBLIC)),
      toOption(titles.SELECT_PRELUDE_TITLE, 2, 2, toCards(CardName.LOAN, CardName.SUPPLY_DROP)),
      toOption(titles.SELECT_PROJECTS_TITLE, 0, 2, toCards(CardName.ANTS, CardName.BIRDS)),
    ],
  } as unknown as PlayerInputModel;

  /** The recorded game, before this player has a corporation. */
  function createView(overrides: Partial<PlayerViewModel>, phase: Phase = Phase.RESEARCH): PlayerViewModel {
    const view = structuredClone(ownTurn) as unknown as PlayerViewModel;
    return {
      ...view,
      thisPlayer: {...view.thisPlayer, tableau: []},
      game: {...view.game, phase, gameOptions: {...view.game.gameOptions, initialDraftVariant: true}},
      waitingFor: undefined,
      cardsInHand: [],
      ceoCardsInHand: [],
      draftedCards: [],
      pickedCorporationCard: [],
      preludeCardsInHand: [],
      ...overrides,
    };
  }

  async function createWrapper(playerView: PlayerViewModel) {
    const wrapper = mount(DesktopSetup, {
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
      props: {playerView},
      attachTo: document.body,
    });
    await flushPromises();
    return wrapper;
  }

  type Wrapper = Awaited<ReturnType<typeof createWrapper>>;

  function groupsOf(wrapper: Wrapper) {
    return wrapper.findAll('[data-test=cards]').map((group) => ({
      title: group.find('h2').text(),
      cards: group.findAll('[data-card]').map((card) => card.attributes('data-card')),
    }));
  }

  it('shows the players, the choice, and the game below it', async () => {
    const view = createView({waitingFor: SELECTION});
    const wrapper = await createWrapper(view);

    expect(wrapper.findAll('[data-test=player]')).has.length(view.players.length);
    expect(wrapper.find('.select-initial-cards--desktop').exists()).is.true;
    expect(wrapper.findAll('.select-initial-cards [data-card]')).has.length(6);
    expect(groupsOf(wrapper)).is.empty;

    await wrapper.find('[data-test=to-details]').trigger('click');
    expect(scrolledTo).includes(wrapper.find('[data-test=details]').element);
    wrapper.unmount();
  });

  it('turns the page-wide rules on only while it is mounted', async () => {
    const wrapper = await createWrapper(createView({waitingFor: SELECTION}));
    expect(document.documentElement.classList.contains('desktop-ui')).is.true;

    wrapper.unmount();
    expect(document.documentElement.classList.contains('desktop-ui')).is.false;
  });

  it('has the phone layout on a narrow screen, until the phone is turned', async () => {
    vi.stubGlobal('innerWidth', 390);
    const wrapper = await createWrapper(createView({waitingFor: SELECTION}));
    const phoneParts = () => [
      wrapper.classes('desktop-setup--phone'),
      document.documentElement.classList.contains('desktop-ui--phone'),
      wrapper.find('.phone-tabs').exists(),
      wrapper.find('[data-test=zoom-in]').exists(),
    ];
    expect(phoneParts()).deep.eq([true, true, true, true]);

    vi.stubGlobal('innerWidth', 844);
    window.dispatchEvent(new Event('resize'));
    await flushPromises();
    expect(phoneParts()).deep.eq([false, false, false, false]);

    vi.stubGlobal('innerWidth', 390);
    window.dispatchEvent(new Event('resize'));
    await flushPromises();
    wrapper.unmount();
    expect(document.documentElement.classList.contains('desktop-ui--phone')).is.false;
  });

  it('shows the dealt and the drafted cards in the initial draft', async () => {
    const wrapper = await createWrapper(createView({
      draftedCards: toCards(CardName.ANTS),
      dealtCorporationCards: toCards(CardName.ECOLINE),
      dealtPreludeCards: toCards(CardName.LOAN),
      dealtCeoCards: [],
      dealtProjectCards: [],
    }, Phase.INITIALDRAFTING));

    expect(groupsOf(wrapper)).deep.eq([
      {title: 'Drafted cards', cards: [CardName.ANTS]},
      {title: 'Dealt cards', cards: [CardName.ECOLINE, CardName.LOAN]},
    ]);
    wrapper.unmount();
  });

  it('shows the selected cards while the others choose', async () => {
    const wrapper = await createWrapper(createView({
      pickedCorporationCard: toCards(CardName.ECOLINE),
      preludeCardsInHand: toCards(CardName.LOAN),
      cardsInHand: toCards(CardName.BIRDS),
    }));

    expect(groupsOf(wrapper)).deep.eq([
      {title: 'Your selected cards:', cards: [CardName.ECOLINE, CardName.LOAN, CardName.BIRDS]},
    ]);
    wrapper.unmount();
  });

  it('has no text without a Polish translation', async () => {
    const files = readdirSync(DIRECTORY).map((file) => JSON.parse(readFileSync(DIRECTORY + file, 'utf8')));
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest(Object.assign({}, ...files));
    const reported: Array<string> = [];
    vi.spyOn(console, 'log').mockImplementation((message) => {
      if (String(message).includes('please translate')) {
        reported.push(String(message));
      }
    });

    const wrapper = await createWrapper(createView({waitingFor: SELECTION}));

    expect(wrapper.find('h1').text()).eq('Przygotuj się do pierwszego pokolenia');
    expect(reported).deep.eq([]);
    wrapper.unmount();
  });
});
