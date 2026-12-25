import {mount, VueWrapper} from '@vue/test-utils';
import {globalConfig} from './getLocalVue';
import {expect} from 'chai';
import {afterEach, vi} from 'vitest';
import {CardName} from '@/common/cards/CardName';
import SelectInitialCards from '@/client/components/SelectInitialCards.vue';
import {SelectInitialCardsResponse, InputResponse} from '@/common/inputs/InputResponse';
import ConfirmDialog from '@/client/components/common/ConfirmDialog.vue';
import {Preferences} from '@/client/utils/PreferencesManager';
import * as titles from '@/common/inputs/SelectInitialCards';
import {SelectCardModel} from '@/common/models/PlayerInputModel';
import {CardModel} from '@/common/models/CardModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {asComplete} from './utils/models';

let savedData: InputResponse | undefined;

describe('SelectInitialCards', () => {
  beforeEach(() => {
    savedData = undefined;
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('saves data without prelude', async () => {
    const component = createComponent([CardName.ECOLINE], [CardName.ANTS]);
    expect(component).not.is.undefined;

    const button = getButton(component);
    expect(button.attributes().disabled).not.to.be.undefined;

    const selectCards = component.findAllComponents({name: 'select-card'});
    expect(selectCards).has.length(2);
    selectCards[0].vm.$emit('cardschanged', [CardName.ECOLINE]);

    await component.vm.$nextTick();
    expect(button.attributes().disabled).is.undefined;

    selectCards[1].vm.$emit('cardschanged', [CardName.ANTS]);
    await component.vm.$nextTick();

    await button.trigger('click');

    expect(savedData).to.deep.eq({type: 'initialCards', responses: [
      {type: 'card', cards: [CardName.ECOLINE]},
      {type: 'card', cards: [CardName.ANTS]},
    ]});
  });

  it('Cannot save with only one prelude', async () => {
    const component = createComponent([CardName.ECOLINE], [CardName.ANTS], [CardName.ALLIED_BANK]);
    expect(component).not.is.undefined;

    const selectCards = component.findAllComponents({name: 'select-card'});
    expect(selectCards).has.length(3);
    selectCards[0].vm.$emit('cardschanged', [CardName.ECOLINE]);
    selectCards[1].vm.$emit('cardschanged', [CardName.ALLIED_BANK]);
    selectCards[2].vm.$emit('cardschanged', [CardName.ANTS]);
    await component.vm.$nextTick();

    const button = getButton(component);
    expect(button.attributes().disabled).not.to.be.undefined;
  });

  it('saves data with prelude', async () => {
    const component = createComponent(
      [CardName.ECOLINE],
      [CardName.ANTS],
      [CardName.ALLIED_BANK, CardName.SUPPLY_DROP]);
    expect(component).not.is.undefined;

    const button = getButton(component);
    expect(button.attributes().disabled).not.to.be.undefined;

    const selectCards = component.findAllComponents({name: 'select-card'});
    expect(selectCards).has.length(3);

    selectCards[0].vm.$emit('cardschanged', [CardName.ECOLINE]);
    await component.vm.$nextTick();
    expect(button.attributes().disabled).not.to.be.undefined;

    selectCards[1].vm.$emit('cardschanged', [CardName.ALLIED_BANK, CardName.SUPPLY_DROP]);

    await component.vm.$nextTick();
    expect(button.attributes().disabled).is.undefined;

    selectCards[2].vm.$emit('cardschanged', [CardName.ANTS]);
    await component.vm.$nextTick();

    await button.trigger('click');

    expect(savedData).to.deep.eq({type: 'initialCards', responses: [
      {type: 'card', cards: [CardName.ECOLINE]},
      {type: 'card', cards: [CardName.ALLIED_BANK, CardName.SUPPLY_DROP]},
      {type: 'card', cards: [CardName.ANTS]},
    ]});

    await component.vm.$nextTick();
    const confirmationDialog = component.vm.$refs.confirmation as InstanceType<typeof ConfirmDialog>;
    expect(confirmationDialog.$data.shown).is.false;
  });

  it('shows error when no project cards selected', async () => {
    const component = createComponent([CardName.ECOLINE], [CardName.ANTS]);
    const selectCards = component.findAllComponents({name: 'select-card'});
    selectCards[0].vm.$emit('cardschanged', [CardName.ECOLINE]);
    await component.vm.$nextTick();

    const button = getButton(component);
    await button.trigger('click');

    expect(savedData).is.undefined;

    await component.vm.$nextTick();
    const confirmationDialog = getConfirmDialog(component);
    expect(confirmationDialog.$data.shown).is.true;
  });

  it('shows error when prelude cards are selected but not project cards', async () => {
    const component = createComponent(
      [CardName.ECOLINE],
      [CardName.ANTS],
      [CardName.ALLIED_BANK, CardName.SUPPLY_DROP]);

    const selectCards = component.findAllComponents({name: 'select-card'});
    selectCards[0].vm.$emit('cardschanged', [CardName.ECOLINE]);
    selectCards[1].vm.$emit('cardschanged', [CardName.ALLIED_BANK, CardName.SUPPLY_DROP]);
    await component.vm.$nextTick();
    const button = getButton(component);
    await button.trigger('click');
    expect(savedData).is.undefined;

    await component.vm.$nextTick();
    const confirmationDialog = getConfirmDialog(component);
    expect(confirmationDialog.$data.shown).is.true;
  });

  it('Counts Head Start in the M€ after preludes', async () => {
    const component = createComponent(
      [CardName.ECOLINE],
      [CardName.ANTS, CardName.TARDIGRADES, CardName.BIRDS],
      [CardName.HEAD_START, CardName.LOAN]);

    const selectCards = component.findAllComponents({name: 'select-card'});
    selectCards[0].vm.$emit('cardschanged', [CardName.ECOLINE]);
    selectCards[1].vm.$emit('cardschanged', [CardName.HEAD_START, CardName.LOAN]);
    selectCards[2].vm.$emit('cardschanged', [CardName.ANTS, CardName.TARDIGRADES, CardName.BIRDS]);
    await component.vm.$nextTick();

    expect(component.vm.getAfterPreludes()).eq(6 + 30);
  });

  it('Cannot select two ceos', async () => {
    const component = createComponent([CardName.ECOLINE], [CardName.ANTS], undefined, [CardName.FLOYD, CardName.HAL9000, CardName.ENDER]);
    expect(component).not.is.undefined;

    const selectCards = component.findAllComponents({name: 'select-card'});
    expect(selectCards).has.length(3);
    selectCards[0].vm.$emit('cardschanged', [CardName.ECOLINE]);
    selectCards[1].vm.$emit('cardschanged', [CardName.FLOYD, CardName.HAL9000]);
    selectCards[2].vm.$emit('cardschanged', [CardName.ANTS]);
    await component.vm.$nextTick();

    const button = getButton(component);
    expect(button.attributes().disabled).not.to.be.undefined;
  });

  describe('on the desktop screen', () => {
    const CORPORATIONS = [CardName.ECOLINE, CardName.THARSIS_REPUBLIC];
    const PROJECTS = [CardName.ANTS, CardName.BIRDS, CardName.COMET];
    const PRELUDES = [CardName.ALLIED_BANK, CardName.LOAN, CardName.SUPPLY_DROP];
    const DESKTOP = {show_alerts: true, desktop_ui: true};

    type Component = ReturnType<typeof createComponent>;

    async function choose(component: Component, ...cards: Array<CardName>) {
      for (const name of cards) {
        await component.find(`label:has([data-card="${name}"]) input`).setValue(true);
      }
    }

    function textOf(component: Component, selector: string) {
      const element = component.find(selector);
      return element.exists() ? element.text() : undefined;
    }

    it('draws the cards in its own way, in a group for each kind', () => {
      const component = createComponent(CORPORATIONS, PROJECTS, PRELUDES, [CardName.FLOYD], DESKTOP);

      const cardsOf = (group: string) => component.findAll(`[data-test=${group}] [data-card]`).map((card) => card.attributes('data-card'));
      expect(cardsOf('corporations')).deep.eq(CORPORATIONS);
      expect(cardsOf('preludes')).has.members(PRELUDES);
      expect(cardsOf('ceos')).deep.eq([CardName.FLOYD]);
      expect(cardsOf('projects')).has.members(PROJECTS);
      expect(component.findAllComponents({name: 'Card'})).is.empty;
    });

    it('has the full cards in the old view', () => {
      const component = createComponent(CORPORATIONS, PROJECTS);

      expect(component.findAllComponents({name: 'Card'})).has.length(5);
      expect(component.find('[data-card]').exists()).is.false;
      expect(component.find('[data-test=money]').exists()).is.false;
    });

    it('counts what is selected and what is left', async () => {
      const component = createComponent(CORPORATIONS, PROJECTS, PRELUDES, undefined, DESKTOP);
      expect(textOf(component, '[data-test=preludes] [data-test=count]')).eq('0 of 2');
      expect(textOf(component, '[data-test=projects] [data-test=count]')).eq('Selected: 0, 0 M€ in total');
      expect(textOf(component, '.select-initial-cards-foot [data-test=money]')).is.undefined;

      await choose(component, CardName.THARSIS_REPUBLIC, CardName.LOAN, CardName.SUPPLY_DROP, CardName.ANTS, CardName.BIRDS);

      expect(textOf(component, '[data-test=preludes] [data-test=count]')).eq('2 of 2');
      expect(textOf(component, '[data-test=projects] [data-test=count]')).eq('Selected: 2, 6 M€ in total');
      expect(textOf(component, '.select-initial-cards-foot [data-test=money]')).eq('64 M€');
      expect(textOf(component, '[data-test=sum]')).eq('40 − 6 + 30');
    });

    it('uses the card cost of the corporation', async () => {
      const component = createComponent([CardName.POLYPHEMOS], PROJECTS, undefined, undefined, DESKTOP);

      await choose(component, CardName.POLYPHEMOS, CardName.ANTS);

      expect(textOf(component, '[data-test=projects] h2')).eq('Buy cards for 5 M€ each');
      expect(textOf(component, '[data-test=sum]')).eq('50 − 5');
    });

    it('saves the same data', async () => {
      const component = createComponent(CORPORATIONS, PROJECTS, PRELUDES, undefined, DESKTOP);
      await choose(component, CardName.ECOLINE, CardName.ALLIED_BANK);
      expect(getButton(component).attributes().disabled).is.not.undefined;
      expect(textOf(component, '.tm-warning')).eq('Select 2 preludes');

      await choose(component, CardName.SUPPLY_DROP, CardName.COMET);
      await getButton(component).trigger('click');

      expect(savedData).deep.eq({type: 'initialCards', responses: [
        {type: 'card', cards: [CardName.ECOLINE]},
        {type: 'card', cards: [CardName.ALLIED_BANK, CardName.SUPPLY_DROP]},
        {type: 'card', cards: [CardName.COMET]},
      ]});
    });

    function shownGroups(component: Component): Array<string | undefined> {
      return component.findAll<HTMLElement>('.select-initial-cards-group')
        .filter((group) => group.element.style.display !== 'none')
        .map((group) => group.attributes('data-test'));
    }

    it('shows one group at a time on a phone', async () => {
      vi.stubGlobal('innerWidth', 390);
      const component = createComponent(CORPORATIONS, PROJECTS, PRELUDES, [CardName.FLOYD], DESKTOP);
      const tabs = () => component.findAll('.phone-tab').map((tab) => tab.text());
      expect(tabs()).deep.eq(['Corporation', 'Preludes 0/2', 'CEO 0/1', 'Cards 0']);

      for (const group of ['preludes', 'ceos', 'projects', 'corporations']) {
        await component.find(`[data-test=tab-${group}]`).trigger('click');
        expect(shownGroups(component)).deep.eq([group]);
      }

      await choose(component, CardName.LOAN, CardName.FLOYD, CardName.ANTS, CardName.BIRDS);
      expect(tabs()).deep.eq(['Corporation', 'Preludes 1/2', 'CEO 1/1', 'Cards 2']);
    });

    it('has the warning in place of the button on a phone', async () => {
      vi.stubGlobal('innerWidth', 390);
      const component = createComponent(CORPORATIONS, PROJECTS, undefined, undefined, DESKTOP);
      const button = '.select-initial-cards-foot .btn';
      await component.vm.$nextTick();
      expect(textOf(component, '.tm-warning')).eq('Select a corporation');
      expect(component.find(button).exists()).is.false;

      await choose(component, CardName.ECOLINE, CardName.ANTS);

      expect(component.find('.tm-warning').exists()).is.false;
      await component.find(button).trigger('click');
      expect(savedData).deep.eq({type: 'initialCards', responses: [
        {type: 'card', cards: [CardName.ECOLINE]},
        {type: 'card', cards: [CardName.ANTS]},
      ]});
    });

    for (const run of [
      {name: 'a wider screen', width: 760, preferences: DESKTOP},
      {name: 'the old view on a phone', width: 390, preferences: {show_alerts: true}},
    ]) {
      it('shows all groups on ' + run.name, () => {
        vi.stubGlobal('innerWidth', run.width);
        const component = createComponent(CORPORATIONS, PROJECTS, PRELUDES, undefined, run.preferences);

        expect(component.find('.phone-tabs').exists()).is.false;
        expect(shownGroups(component)).deep.eq(['corporations', 'preludes', 'projects']);
        expect(getButton(component).attributes().disabled).is.not.undefined;
      });
    }
  });
});

function getButton(component: VueWrapper<InstanceType<typeof SelectInitialCards>>) {
  return component.findAllComponents({name: 'AppButton'})[0];
}

function getConfirmDialog(component: VueWrapper<InstanceType<typeof SelectInitialCards>>): InstanceType<typeof ConfirmDialog> {
  return component.vm.$refs.confirmation as InstanceType<typeof ConfirmDialog>;
}

function createComponent(corpCards: Array<CardName>, projectCards: Array<CardName>, preludeCards?: Array<CardName>, ceoCards?: Array<CardName>, preferences: Partial<Preferences> = {show_alerts: true}) {
  const toObject = (cards: Array<CardName>) => cards.map((name) => {
    return {name} as CardModel;
  });
  const options: Array<SelectCardModel> = [{
    type: 'card',
    title: titles.SELECT_CORPORATION_TITLE,
    buttonLabel: 'x',
    cards: toObject(corpCards),
    max: 1,
    min: 1,
    showOnlyInLearnerMode: false,
    selectBlueCardAction: false,
    showOwner: false,
    showSelectAll: false,
  }, {
    type: 'card',
    title: titles.SELECT_PROJECTS_TITLE,
    buttonLabel: 'x',
    cards: toObject(projectCards),
    max: projectCards.length,
    min: 1,
    showOnlyInLearnerMode: false,
    selectBlueCardAction: false,
    showOwner: false,
    showSelectAll: false,
  }];

  if (preludeCards) {
    options.splice(1, 0, {
      type: 'card',
      title: titles.SELECT_PRELUDE_TITLE,
      buttonLabel: 'x',
      cards: toObject(preludeCards),
      max: 2,
      min: 2,
      showOnlyInLearnerMode: false,
      selectBlueCardAction: false,
      showOwner: false,
      showSelectAll: false,
    });
  }
  if (ceoCards) {
    options.push({
      type: 'card',
      title: titles.SELECT_CEO_TITLE,
      buttonLabel: 'x',
      cards: toObject(ceoCards),
      max: 1,
      min: 1,
      showOnlyInLearnerMode: false,
      selectBlueCardAction: false,
      showOwner: false,
      showSelectAll: false,
    });
  }

  return mount(SelectInitialCards, {
    ...globalConfig,
    props: {
      playerView: asComplete<PlayerViewModel>({
        id: 'p1',
        dealtCorporationCards: [],
        thisPlayer: {actionsThisGeneration: []},
        game: {},
      }),
      playerinput: {
        type: 'initialCards',
        title: 'selectInitialCards',
        buttonLabel: 'save',
        options,
      },
      onsave: function(data: SelectInitialCardsResponse) {
        savedData = data;
      },
      showsave: true,
      preferences: preferences as Readonly<Preferences>,
    },
  });
}
