import {flushPromises, mount} from '@vue/test-utils';
import {expect} from 'chai';
import {vi} from 'vitest';
import {nextTick} from 'vue';
import {getCards} from '@/client/cards/ClientCardManifest';
import {ActionMenu} from '@/client/components/desktop/ActionMenu';
import CompactCard from '@/client/components/desktop/CompactCard.vue';
import HandBar from '@/client/components/desktop/HandBar.vue';
import {HandOrder} from '@/client/components/desktop/HandOrder';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {CardOrderStorage} from '@/client/utils/CardOrderStorage';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {CardName} from '@/common/cards/CardName';
import {CardType} from '@/common/cards/CardType';
import {CardModel} from '@/common/models/CardModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import uiPl from '@/locales/pl/ui.json';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {globalConfig} from '../getLocalVue';
import {fakePlayerViewModel} from '../testHelpers';
import ownTurn from './fixtures/own-turn.json';
import rivalsTurn from './fixtures/rivals-turn.json';

const VISIBLE_WIDTH = 450;
/** Pixels from one card to the next. There is no gap, so 4.5 cards fit. */
const CARD_WIDTH = 100;

describe('HandBar', () => {
  useFakeLocalStorage();

  /** Reports a new size of the hand. */
  let resize: () => void;
  let reducedMotion: boolean;

  beforeEach(() => {
    PreferencesManager.resetForTest();
    setTranslationsForTest(undefined);
    reducedMotion = false;
    vi.stubGlobal('matchMedia', () => ({matches: reducedMotion}));
    vi.stubGlobal('ResizeObserver', class {
      public constructor(private readonly callback: () => void) {}
      public observe(element: HTMLElement) {
        if (element.matches('[data-test=hand-cards]')) {
          resize = this.callback;
        }
      }
      public disconnect() {}
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    global.localStorage.clear();
    PreferencesManager.resetForTest();
    setTranslationsForTest(undefined);
  });

  const PROJECTS = getCards((card) => card.type === CardType.AUTOMATED).slice(0, 20).map(({name}): CardModel => ({name}));

  function viewOf(cardsInHand: ReadonlyArray<CardModel>): PlayerViewModel {
    return fakePlayerViewModel({id: 'p-hand', cardsInHand});
  }

  function createWrapper(playerView: PlayerViewModel, cards: ReadonlyArray<CardModel> = playerView.cardsInHand) {
    const order = new HandOrder(playerView.id);
    return mount(HandBar, {...globalConfig, props: {playerView, cards, order}, attachTo: document.body});
  }

  type Wrapper = ReturnType<typeof createWrapper>;
  type Scroll = {left?: number, behavior?: string};

  /** Mounts a hand and gives it the layout that jsdom lacks. */
  async function createHand(count: number) {
    const wrapper = createWrapper(viewOf(PROJECTS.slice(0, count)));
    const list = wrapper.find<HTMLElement>('[data-test=hand-cards]').element;
    let scrollLeft = 0;
    const scrollWidth = () => Math.max(VISIBLE_WIDTH, list.children.length * CARD_WIDTH);
    Object.defineProperties(list, {
      clientWidth: {value: VISIBLE_WIDTH},
      scrollWidth: {get: scrollWidth},
      scrollLeft: {
        get: () => scrollLeft,
        set: (value: number) => {
          scrollLeft = Math.min(scrollWidth() - VISIBLE_WIDTH, Math.max(0, value));
          list.dispatchEvent(new Event('scroll'));
        },
      },
    });
    const scrolls: Array<Scroll> = [];
    list.scrollBy = (options?: Scroll | number) => {
      if (typeof options === 'object') {
        scrolls.push(options);
        list.scrollLeft += options.left ?? 0;
      }
    };
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function(this: HTMLElement) {
      return this === list ?
        new DOMRect(0, 0, VISIBLE_WIDTH, 100) :
        new DOMRect(Array.from(list.children).indexOf(this) * CARD_WIDTH - scrollLeft, 0, CARD_WIDTH, 100);
    });
    resize();
    await nextTick();
    return {wrapper, list, scrolls};
  }

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function namesOf(wrapper: Wrapper): Array<CardName> {
    return wrapper.findAllComponents(CompactCard).map((card) => card.props('card').name);
  }

  /** What the arrows say. `undefined` for an arrow that is not there. */
  function arrowsOf(wrapper: Wrapper): {left: string | undefined, right: string | undefined} {
    const textOf = (selector: string) => {
      const arrow = wrapper.find(selector);
      return arrow.exists() ? arrow.text() : undefined;
    };
    return {left: textOf('[data-test=scroll-left]'), right: textOf('[data-test=scroll-right]')};
  }

  function fadesOf(list: HTMLElement): {left: boolean, right: boolean} {
    return {
      left: list.classList.contains('desktop-hand-cards--more-before'),
      right: list.classList.contains('desktop-hand-cards--more-after'),
    };
  }

  function press(element: Element | null, init: {key: string, altKey?: boolean}): KeyboardEvent {
    const event = new KeyboardEvent('keydown', {bubbles: true, cancelable: true, ...init});
    element?.dispatchEvent(event);
    return event;
  }

  for (const run of [
    {count: 0, expected: {badge: '0 cards', right: undefined}},
    {count: 1, expected: {badge: '1 card', right: undefined}},
    {count: 3, expected: {badge: '3 cards', right: undefined}},
    {count: 8, expected: {badge: '8 cards', right: '+4'}},
    {count: 20, expected: {badge: '20 cards', right: '+16'}},
  ]) {
    it('shows how many cards there are and are out of view: ' + run.count, async () => {
      const {wrapper, list} = await createHand(run.count);

      expect(wrapper.find('[data-test=hand-count]').text()).eq(run.expected.badge);
      expect(namesOf(wrapper)).has.length(run.count);
      expect(arrowsOf(wrapper)).deep.eq({left: undefined, right: run.expected.right});
      expect(fadesOf(list)).deep.eq({left: false, right: run.expected.right !== undefined});
    });
  }

  it('scrolls by one card with the arrows', async () => {
    const {wrapper, list, scrolls} = await createHand(8);

    await wrapper.find('[data-test=scroll-right]').trigger('click');
    expect(scrolls).deep.eq([{left: CARD_WIDTH, behavior: 'smooth'}]);
    expect(arrowsOf(wrapper)).deep.eq({left: '+1', right: '+3'});
    expect(fadesOf(list)).deep.eq({left: true, right: true});

    for (let i = 0; i < 3; i++) {
      await wrapper.find('[data-test=scroll-right]').trigger('click');
    }
    // The end is half a card further than three cards, so four are fully or partly gone.
    expect(arrowsOf(wrapper)).deep.eq({left: '+4', right: undefined});
    expect(fadesOf(list)).deep.eq({left: true, right: false});

    await wrapper.find('[data-test=scroll-left]').trigger('click');
    expect(scrolls[4]).deep.eq({left: -CARD_WIDTH, behavior: 'smooth'});
    expect(arrowsOf(wrapper)).deep.eq({left: '+3', right: '+1'});
  });

  it('does not animate with reduced motion', async () => {
    reducedMotion = true;
    const {wrapper, scrolls} = await createHand(8);

    await wrapper.find('[data-test=scroll-right]').trigger('click');

    expect(scrolls[0].behavior).eq('auto');
  });

  it('keeps the focus when an arrow disappears', async () => {
    const {wrapper, list} = await createHand(6);

    const right = wrapper.find<HTMLElement>('[data-test=scroll-right]');
    right.element.focus();
    await right.trigger('click');
    expect(document.activeElement === right.element).is.true;
    await right.trigger('click');
    expect(wrapper.find('[data-test=scroll-right]').exists()).is.false;
    expect(document.activeElement === list.lastElementChild).is.true;

    const left = wrapper.find<HTMLElement>('[data-test=scroll-left]');
    left.element.focus();
    await left.trigger('click');
    await left.trigger('click');
    expect(wrapper.find('[data-test=scroll-left]').exists()).is.false;
    expect(document.activeElement === list.firstElementChild).is.true;
  });

  for (const run of [
    {name: 'pixels', count: 8, init: {deltaY: 100}, expected: {scrollLeft: 100, prevented: true}},
    {name: 'lines', count: 8, init: {deltaY: 3, deltaMode: 1}, expected: {scrollLeft: 90, prevented: true}},
    {name: 'pages', count: 20, init: {deltaY: 1, deltaMode: 2}, expected: {scrollLeft: 450, prevented: true}},
    {name: 'zoom', count: 8, init: {deltaY: 100, ctrlKey: true}, expected: {scrollLeft: 0, prevented: false}},
    {name: 'sideways', count: 8, init: {deltaX: 100, deltaY: 10}, expected: {scrollLeft: 0, prevented: false}},
    {name: 'everything fits', count: 3, init: {deltaY: 100}, expected: {scrollLeft: 0, prevented: false}},
  ]) {
    it('scrolls with the wheel: ' + run.name, async () => {
      const {list} = await createHand(run.count);

      const event = new WheelEvent('wheel', {bubbles: true, cancelable: true, ...run.init});
      list.firstElementChild?.dispatchEvent(event);

      expect(list.scrollLeft).eq(run.expected.scrollLeft);
      expect(event.defaultPrevented).eq(run.expected.prevented);
    });
  }

  for (const run of [
    {from: 1, init: {key: 'ArrowRight'}, expected: 2},
    {from: 1, init: {key: 'ArrowLeft'}, expected: 0},
    {from: 1, init: {key: 'End'}, expected: 7},
    {from: 5, init: {key: 'Home'}, expected: 0},
    {from: 0, init: {key: 'ArrowLeft'}, expected: 0},
    {from: 7, init: {key: 'ArrowRight'}, expected: 7},
    {from: 1, init: {key: 'ArrowLeft', altKey: true}, expected: 1},
    {from: 1, init: {key: 'a'}, expected: 1},
  ]) {
    it('moves between the cards with the keyboard ' + JSON.stringify(run), async () => {
      const {list} = await createHand(8);
      const cards = Array.from(list.children) as Array<HTMLElement>;
      cards[run.from].focus();

      const event = press(document.activeElement, run.init);

      expect(cards.findIndex((card) => card === document.activeElement)).eq(run.expected);
      expect(event.defaultPrevented).eq(run.from !== run.expected);
    });
  }

  for (const run of [
    {name: 'to the next card', focused: 1, remaining: [0, 2, 3], expected: 2},
    {name: 'to the last card', focused: 3, remaining: [0, 1], expected: 1},
    {name: 'to the same card when others leave', focused: 3, remaining: [1, 3], expected: 3},
    {name: 'to the button when the hand is empty', focused: 0, remaining: [], expected: undefined},
  ]) {
    it('moves the focus when cards leave the hand: ' + run.name, async () => {
      const {wrapper} = await createHand(4);
      wrapper.findAll<HTMLElement>('.desktop-hand-card')[run.focused].element.focus();

      const playerView = viewOf(run.remaining.map((index) => PROJECTS[index]));
      await wrapper.setProps({playerView, cards: playerView.cardsInHand});
      await flushPromises();

      const expected = run.expected === undefined ?
        wrapper.find('[data-test=toggle-hand]') :
        wrapper.findAll('.desktop-hand-card')[run.remaining.indexOf(run.expected)];
      expect(document.activeElement === expected.element).is.true;
    });
  }

  for (const run of [
    {name: 'the first card', count: 4, selected: undefined, expected: 0},
    {name: 'the selected card', count: 4, selected: 2, expected: 2},
    {name: 'the button when the hand is empty', count: 0, selected: undefined, expected: undefined},
  ]) {
    it('takes the focus on ' + run.name, async () => {
      const {wrapper, list} = await createHand(run.count);
      for (const card of list.children) {
        card.scrollIntoView = () => {};
      }
      await wrapper.setProps({selected: run.selected === undefined ? undefined : PROJECTS[run.selected].name});

      wrapper.vm.focus();

      const expected = run.expected === undefined ?
        wrapper.find('[data-test=toggle-hand]') :
        wrapper.findAll('.desktop-hand-card')[run.expected];
      expect(document.activeElement === expected.element).is.true;
    });
  }

  it('leaves the focus alone when it is elsewhere', async () => {
    const {wrapper} = await createHand(4);

    const playerView = viewOf(PROJECTS.slice(1, 4));
    await wrapper.setProps({playerView, cards: playerView.cardsInHand});
    await flushPromises();

    expect(document.activeElement === document.body).is.true;
  });

  it('counts again when cards are drawn', async () => {
    const {wrapper} = await createHand(3);

    const playerView = viewOf(PROJECTS.slice(0, 6));
    await wrapper.setProps({playerView, cards: playerView.cardsInHand});
    await flushPromises();

    expect(arrowsOf(wrapper)).deep.eq({left: undefined, right: '+2'});
  });

  it('scrolls the selected card into view', async () => {
    const {wrapper, list} = await createHand(8);
    const scrolledTo: Array<Element> = [];
    for (const card of list.children) {
      card.scrollIntoView = () => scrolledTo.push(card);
    }

    await wrapper.findAll('.desktop-hand-card')[4].trigger('click');
    expect(wrapper.emitted('select')).deep.eq([[PROJECTS[4].name]]);
    await wrapper.setProps({selected: PROJECTS[4].name});

    expect(scrolledTo.map((card) => card === list.children[4])).deep.eq([true]);
    expect(wrapper.findAll('.desktop-hand-card')[4].attributes('aria-pressed')).eq('true');

    await wrapper.setProps({selected: undefined});
    expect(scrolledTo).has.length(1);
  });

  it('says which cards can be played on the own turn', () => {
    const playerView = structuredClone(ownTurn) as unknown as PlayerViewModel;
    const cards = [{name: CardName.DONATION}, ...playerView.cardsInHand];
    const wrapper = createWrapper(playerView, cards);

    const playable = Object.fromEntries(wrapper.findAllComponents(CompactCard)
      .map((card) => [card.props('card').name, card.props('playable')]));

    expect(playable).deep.eq({
      [CardName.DONATION]: undefined,
      [CardName.COMMUNITY_SERVICES]: true,
      [CardName.IO_SULPHUR_RESEARCH]: true,
      [CardName.MICRO_MILLS]: true,
      [CardName.NATURAL_PRESERVE]: true,
      [CardName.LOCAL_HEAT_TRAPPING]: false,
      [CardName.VENUS_GOVERNOR]: false,
      [CardName.CARETAKER_CONTRACT]: false,
    });
  });

  it('does not know which cards can be played on the turn of another player', () => {
    const wrapper = createWrapper(structuredClone(rivalsTurn) as unknown as PlayerViewModel);

    const playable = wrapper.findAllComponents(CompactCard).map((card) => card.props('playable'));

    expect(playable).is.not.empty;
    expect(new Set(playable)).deep.eq(new Set([undefined]));
  });

  /** In the order the server sends them. */
  const SORTABLE: ReadonlyArray<CardModel> = [
    {name: CardName.DOMED_CRATER, calculatedCost: 24},
    {name: CardName.COMET, calculatedCost: 21},
    {name: CardName.ANTS, calculatedCost: 9},
    {name: CardName.ALGAE, calculatedCost: 10},
  ];
  const PLAYABLE: ReadonlyArray<CardName> = [CardName.COMET, CardName.ANTS, CardName.ALGAE];

  /** The player's own turn, with `SORTABLE` in the hand. */
  function sortableView(playable: ReadonlyArray<CardName>): PlayerViewModel {
    const playerView = structuredClone(ownTurn) as unknown as PlayerViewModel;
    const input = ActionMenu.from(playerView.waitingFor)?.get('playCard')?.input;
    if (input === undefined) {
      throw new Error('The menu has no cards to play');
    }
    input.cards = SORTABLE.map((card) => ({...card, isDisabled: !playable.includes(card.name)}));
    return {...playerView, id: 'p-hand', cardsInHand: SORTABLE};
  }

  function sortOf(wrapper: Wrapper): string {
    return wrapper.find<HTMLSelectElement>('[data-test=sort]').element.value;
  }

  for (const run of [
    {key: 'cost', expected: [CardName.ANTS, CardName.ALGAE, CardName.COMET, CardName.DOMED_CRATER]},
    {key: 'playable', expected: [CardName.COMET, CardName.ANTS, CardName.ALGAE, CardName.DOMED_CRATER]},
    {key: 'type', expected: [CardName.ALGAE, CardName.DOMED_CRATER, CardName.ANTS, CardName.COMET]},
    {key: 'vp', expected: [CardName.DOMED_CRATER, CardName.ANTS, CardName.ALGAE, CardName.COMET]},
  ]) {
    it('sorts the cards and remembers the order: ' + run.key, async () => {
      const wrapper = createWrapper(sortableView(PLAYABLE));

      await wrapper.find('[data-test=sort]').setValue(run.key);

      expect(namesOf(wrapper)).deep.eq(run.expected);
      expect(sortOf(wrapper)).eq(run.key);
      expect(CardOrderStorage.getCardOrder('p-hand')).deep.eq(Object.fromEntries(run.expected.map((name, index) => [name, index + 1])));
      wrapper.unmount();
      expect(namesOf(createWrapper(sortableView(PLAYABLE)))).deep.eq(run.expected);
    });
  }

  it('restores the order of the server', async () => {
    const wrapper = createWrapper(sortableView(PLAYABLE));

    await wrapper.find('[data-test=sort]').setValue('cost');
    await wrapper.find('[data-test=sort]').setValue('');

    expect(namesOf(wrapper)).deep.eq(SORTABLE.map((card) => card.name));
    expect(CardOrderStorage.getCardOrder('p-hand')).deep.eq({});
  });

  it('keeps the sort when what is playable changes, also after a reload', async () => {
    const wrapper = createWrapper(sortableView(PLAYABLE));
    await wrapper.find('[data-test=sort]').setValue('playable');

    // A turn of another player says nothing about the cards, so they stay where they are.
    await wrapper.setProps({playerView: {...sortableView(PLAYABLE), waitingFor: undefined}});
    expect(namesOf(wrapper)).deep.eq([CardName.COMET, CardName.ANTS, CardName.ALGAE, CardName.DOMED_CRATER]);
    expect(sortOf(wrapper)).eq('playable');
    wrapper.unmount();

    const reloaded = createWrapper(sortableView([CardName.ALGAE]));
    await nextTick();
    expect(namesOf(reloaded)).deep.eq([CardName.ALGAE, CardName.COMET, CardName.ANTS, CardName.DOMED_CRATER]);
    expect(sortOf(reloaded)).eq('playable');
  });

  it('ends the sort when the cards are moved by hand', async () => {
    const playerView = sortableView(PLAYABLE);
    const order = new HandOrder(playerView.id);
    const wrapper = createWrapper(playerView);
    await wrapper.find('[data-test=sort]').setValue('cost');

    order.set([CardName.COMET]);

    expect(new HandOrder(playerView.id).sortKey).is.undefined;
  });

  it('puts playable cards first only when it knows them', async () => {
    const wrapper = createWrapper(sortableView(PLAYABLE));
    const option = wrapper.find<HTMLOptionElement>('[data-test=sort] option[value=playable]');
    expect(option.element.disabled).is.false;

    await wrapper.setProps({playerView: viewOf(SORTABLE)});

    expect(option.element.disabled).is.true;
  });

  it('scrolls to the start after sorting', async () => {
    const {wrapper, list} = await createHand(8);
    list.scrollLeft = 200;

    await wrapper.find('[data-test=sort]').setValue('cost');

    expect(list.scrollLeft).eq(0);
  });

  it('folds the cards and remembers it', async () => {
    const {wrapper} = await createHand(8);
    const toggle = wrapper.find('[data-test=toggle-hand]');
    const foldedOf = (hand: Wrapper) => hand.findAllComponents(CompactCard).map((card) => card.props('folded'));
    expect(foldedOf(wrapper)).deep.eq(Array(8).fill(false));
    expect(toggle.text()).eq('Fold cards');
    expect(toggle.attributes('aria-expanded')).eq('true');

    await toggle.trigger('click');
    expect(foldedOf(wrapper)).deep.eq(Array(8).fill(true));
    expect(toggle.text()).eq('Unfold cards');
    expect(toggle.attributes('aria-expanded')).eq('false');

    // Reads the preferences from the storage, as a new page does.
    wrapper.unmount();
    PreferencesManager.resetForTest();
    const reloaded = createWrapper(viewOf(PROJECTS.slice(0, 8)));
    expect(foldedOf(reloaded)).deep.eq(Array(8).fill(true));

    await reloaded.find('[data-test=toggle-hand]').trigger('click');
    expect(foldedOf(reloaded)).deep.eq(Array(8).fill(false));
    expect(PreferencesManager.INSTANCE.values().hide_hand).is.false;
  });

  it('keeps the cards folded where whole ones don\'t fit, whatever the preference says', async () => {
    const {wrapper} = await createHand(8);

    await wrapper.setProps({alwaysFolded: true});

    expect(wrapper.findAllComponents(CompactCard).every((card) => card.props('folded'))).is.true;
    expect(wrapper.find('[data-test=toggle-hand]').exists()).is.false;
    expect(PreferencesManager.INSTANCE.values().hide_hand).is.false;
  });

  it('is translated', async () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest(uiPl);
    const {wrapper} = await createHand(6);

    expect(wrapper.find('[data-test=hand-count]').text()).eq('6 kart');
    expect(wrapper.find('[data-test=scroll-right]').attributes('aria-label')).eq('Przewiń w prawo, poza widokiem: 2 karty');
    expect(wrapper.findAll('[data-test=sort] option').map((option) => option.text()))
      .deep.eq(['Sortuj', 'Wg kosztu', 'Najpierw grywalne', 'Wg typu', 'Wg punktów']);
    expect(wrapper.find('[data-test=toggle-hand]').text()).eq('Zwiń karty');
  });
});
