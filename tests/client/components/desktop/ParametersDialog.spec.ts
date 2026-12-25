import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {ParameterProgress} from '@/client/components/desktop/ParameterProgress';
import ParametersDialog from '@/client/components/desktop/ParametersDialog.vue';
import {GameModel} from '@/common/models/GameModel';
import {useFakeDialog} from '../FakeDialog';
import {globalConfig} from '../getLocalVue';
import {fakeGameModel, fakeGameOptionsModel} from '../testHelpers';

describe('ParametersDialog', () => {
  useFakeDialog();

  function createWrapper(values: Partial<GameModel>, options?: {venus?: boolean, altVenusBoard?: boolean, hazards?: Array<string>}) {
    const gameOptions = fakeGameOptionsModel({altVenusBoard: options?.altVenusBoard ?? false});
    gameOptions.expansions.venus = options?.venus ?? true;
    return mount(ParametersDialog, {
      ...globalConfig,
      props: {
        parameters: ParameterProgress.forGame(fakeGameModel({...values, gameOptions})),
        hazards: options?.hazards ?? [],
      },
    });
  }

  function lines(wrapper: ReturnType<typeof createWrapper>, parameter: string): Array<string> {
    return wrapper.findAll(`[data-test=${parameter}] [data-test=line]`).map((line) => line.text());
  }

  it('lists every bonus, and marks those reached', () => {
    const wrapper = createWrapper({temperature: -14, oxygenLevel: 5, oceans: 4, venusScaleLevel: 8});

    expect(lines(wrapper, 'temperature')).deep.eq([
      '✓ At −24°C: +1 heat production',
      '✓ At −20°C: +1 heat production',
      'At 0°C: new ocean',
    ]);
    expect(lines(wrapper, 'oxygen')).deep.eq(['At 8%: temperature +2°C']);
    expect(lines(wrapper, 'oceans')).deep.eq(['Left: 5']);
    expect(lines(wrapper, 'venus')).deep.eq(['✓ At 8%: 1 card', 'At 16%: 1 TR']);
    expect(wrapper.findAll('.desktop-parameters-reached')).to.have.length(3);
  });

  it('keeps the bonuses at the maximum', () => {
    const wrapper = createWrapper({temperature: 8, oxygenLevel: 14, oceans: 9, venusScaleLevel: 30});

    expect(lines(wrapper, 'oxygen')).deep.eq(['✓ At 8%: temperature +2°C', 'Maximum reached']);
    expect(lines(wrapper, 'oceans')).deep.eq(['Maximum reached']);
    expect(lines(wrapper, 'venus')).deep.eq(['✓ At 8%: 1 card', '✓ At 16%: 1 TR', 'Maximum reached']);
  });

  it('has no Venus without the expansion', () => {
    const wrapper = createWrapper({}, {venus: false});

    expect(wrapper.findAll('tbody tr')).to.have.length(3);
    expect(wrapper.find('[data-test=venus]').exists()).to.be.false;
  });

  it('has the extra bonuses of the alternative Venus board', () => {
    const wrapper = createWrapper({venusScaleLevel: 18}, {altVenusBoard: true});

    expect(lines(wrapper, 'venus')).deep.eq([
      '✓ At 8%: 1 card',
      '✓ At 16%: 1 TR',
      '✓ At 18%: 1 standard resource',
      'At 20%: 1 standard resource',
      'At 22%: 1 standard resource',
      'At 24%: 1 standard resource',
      'At 26%: 1 standard resource',
      'At 28%: 1 standard resource',
      'At 30%: 1 standard resource and 1 resource of any kind',
    ]);
  });

  it('lists the Ares hazards', () => {
    const hazards = createWrapper({}, {hazards: ['Reveal erosions at: 3 oceans', 'Amplify erosions at: −4°C']}).find('[data-test=hazards]');

    expect(hazards.find('h3').text()).eq('Ares hazards');
    expect(hazards.findAll('[data-test=hazard]').map((hazard) => hazard.text()))
      .deep.eq(['Reveal erosions at: 3 oceans', 'Amplify erosions at: −4°C']);
  });

  it('has no section for Ares without hazards', () => {
    expect(createWrapper({}).find('[data-test=hazards]').exists()).to.be.false;
  });

  it('opens and closes', async () => {
    const wrapper = createWrapper({});
    const dialog = wrapper.find('dialog').element;

    wrapper.vm.show();
    expect(dialog.open).to.be.true;

    await wrapper.find('[data-test=close-parameters]').trigger('click');
    expect(dialog.open).to.be.false;
    expect(wrapper.emitted('close')).to.have.length(1);
  });
});
