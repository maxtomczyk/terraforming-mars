import {expect} from 'chai';
import {PluralText} from '@/client/components/desktop/PluralText';
import {setTranslationsForTest} from '@/client/directives/i18n';
import {PreferencesManager} from '@/client/utils/PreferencesManager';
import uiPl from '@/locales/pl/ui.json';
import {useFakeLocalStorage} from '../FakeLocalStorage';

describe('PluralText', () => {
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

  const GERMAN = {'${0} card': '${0} Karte', '${0} cards': '${0} Karten'};
  // No form for 2, 3 and 4, though the language has one.
  const UKRAINIAN = {'${0} card': '${0} картка', '${0} cards': '${0} карток'};

  for (const run of [
    {lang: 'pl', translations: uiPl, count: 0, expected: '0 kart'},
    {lang: 'pl', translations: uiPl, count: 1, expected: '1 karta'},
    {lang: 'pl', translations: uiPl, count: 2, expected: '2 karty'},
    {lang: 'pl', translations: uiPl, count: 5, expected: '5 kart'},
    {lang: 'pl', translations: uiPl, count: 12, expected: '12 kart'},
    {lang: 'pl', translations: uiPl, count: 21, expected: '21 kart'},
    {lang: 'pl', translations: uiPl, count: 22, expected: '22 karty'},
    {lang: 'en', translations: undefined, count: 0, expected: '0 cards'},
    {lang: 'en', translations: undefined, count: 1, expected: '1 card'},
    {lang: 'en', translations: undefined, count: 2, expected: '2 cards'},
    {lang: 'de', translations: GERMAN, count: 1, expected: '1 Karte'},
    {lang: 'de', translations: GERMAN, count: 3, expected: '3 Karten'},
    {lang: 'ua', translations: UKRAINIAN, count: 2, expected: '2 карток'},
    {lang: 'ua', translations: UKRAINIAN, count: 21, expected: '21 картка'},
    {lang: 'ru', translations: {}, count: 2, expected: '2 cards'},
    {lang: 'ru', translations: {}, count: 21, expected: '21 cards'},
  ]) {
    it(`formats ${run.count} in ${run.lang}`, () => {
      PreferencesManager.INSTANCE.set('lang', run.lang);
      setTranslationsForTest(run.translations);

      expect(PluralText.CARDS.format(run.count)).eq(run.expected);
    });
  }
});
