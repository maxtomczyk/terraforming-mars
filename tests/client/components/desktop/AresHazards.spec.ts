import {expect} from 'chai';
import {AresHazards} from '@/client/components/desktop/AresHazards';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {AresData, HazardData} from '@/common/ares/AresData';
import uiPl from '@/locales/pl/ui.json';
import {useFakeLocalStorage} from '../FakeLocalStorage';

describe('AresHazards', () => {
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

  function fakeAresData(hazardData?: Partial<HazardData>): AresData {
    return {
      includeHazards: true,
      hazardData: {
        erosionOceanCount: {threshold: 3, available: true},
        removeDustStormsOceanCount: {threshold: 6, available: true},
        severeErosionTemperature: {threshold: -4, available: true},
        severeDustStormOxygen: {threshold: 5, available: true},
        ...hazardData,
      },
      milestoneResults: [],
    };
  }

  it('describes every hazard', () => {
    expect(AresHazards.describe(fakeAresData())).deep.eq([
      'Reveal erosions at: 3 oceans',
      'Remove dust storms at: 6 oceans',
      'Amplify erosions at: −4°C',
      'Amplify dust storms at: 5% oxygen',
    ]);
  });

  it('follows thresholds that moved', () => {
    expect(AresHazards.describe(fakeAresData({
      erosionOceanCount: {threshold: 1, available: true},
      severeErosionTemperature: {threshold: 0, available: true},
    }))).deep.eq([
      'Reveal erosions at: 1 ocean',
      'Remove dust storms at: 6 oceans',
      'Amplify erosions at: 0°C',
      'Amplify dust storms at: 5% oxygen',
    ]);
  });

  it('leaves out what already happened', () => {
    expect(AresHazards.describe(fakeAresData({
      erosionOceanCount: {threshold: 3, available: false},
      severeDustStormOxygen: {threshold: 5, available: false},
    }))).deep.eq(['Remove dust storms at: 6 oceans', 'Amplify erosions at: −4°C']);
  });

  it('is empty when everything already happened', () => {
    const over = {threshold: 0, available: false};

    expect(AresHazards.describe(fakeAresData({
      erosionOceanCount: over,
      removeDustStormsOceanCount: over,
      severeErosionTemperature: over,
      severeDustStormOxygen: over,
    }))).is.empty;
  });

  it('is empty without Ares', () => {
    expect(AresHazards.describe(undefined)).is.empty;
  });

  it('is translated', () => {
    PreferencesManager.INSTANCE.set('lang', 'pl');
    setTranslationsForTest(uiPl);

    expect(AresHazards.describe(fakeAresData())).deep.eq([
      'Pojawienie się erozji przy: 3 oceanach',
      'Usunięcie burz pyłowych przy: 6 oceanach',
      'Nasilenie erozji przy: −4°C',
      'Nasilenie burz pyłowych przy: 5% tlenu',
    ]);
  });
});
