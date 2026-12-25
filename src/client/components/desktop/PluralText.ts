import {translateTextWithParams} from '@/client/directives/i18n';
import {gameLocaleToIntlLocale} from '@/client/utils/LocaleUtils';
import {getPreferences} from '@/client/utils/PreferencesManager';

/** A translated text about a number of things, such as "8 cards". */
export class PluralText {
  public static readonly CARDS = new PluralText('${0} card', '${0} cards (few)', '${0} cards');
  /** For use after "at", as the translations have the case that goes with it. */
  public static readonly AT_OCEANS = new PluralText('${0} ocean', '${0} oceans (few)', '${0} oceans');

  /**
   * Each form is the English text, and the key of its translation. `${0}` stands for the number.
   *
   * `few` is for languages with another form for numbers such as 2, 3 and 4. English never uses it.
   */
  private constructor(
    private readonly one: string,
    private readonly few: string,
    private readonly other: string) {}

  /** The text for `count` in the player's language, or in English if it has no translation. */
  public format(count: number): string {
    return translateTextWithParams(this.form(count), [String(count)]);
  }

  private form(count: number): string {
    const {lang} = getPreferences();
    const translations = window._translations ?? {};
    // Without a translation the text is in English, so it must follow the rules of English.
    const locale = translations[this.other] === undefined ? 'en' : gameLocaleToIntlLocale(lang);
    switch (new Intl.PluralRules(locale).select(count)) {
    case 'one': return this.one;
    case 'few': return translations[this.few] === undefined ? this.other : this.few;
    default: return this.other;
    }
  }
}
