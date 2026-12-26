import {reactive} from 'vue';
import {safeLocalStorage} from '@/client/utils/SafeLocalStorage';

export type Preferences = {
  learner_mode: boolean,
  enable_sounds: boolean,
  magnify_cards: boolean,
  show_alerts: boolean,
  hide_hand: boolean,
  hide_awards_and_milestones: boolean,
  show_milestone_details: boolean,
  show_award_details: boolean,
  hide_top_bar: boolean,
  small_cards: boolean,
  remove_background: boolean,
  hide_active_cards: boolean,
  hide_automated_cards: boolean,
  hide_event_cards: boolean,
  hide_tile_confirmation: boolean,
  hide_discount_on_cards: boolean,
  hide_animated_sidebar: boolean,
  debug_view: boolean,
  symbol_overlay: boolean,
  animated_title: boolean,
  experimental_ui: boolean,
  /** True when the player asked for the desktop game screen. `DesktopEligibility` decides if a game can use it. */
  desktop_ui: boolean,
  /** False to show the planet and the background of the desktop game screen as a still picture. */
  desktop_animations: boolean,
  /** True to show Mars in 3D on the desktop game screen, if the browser and the screen can. */
  map_3d: boolean,
  remember_create_game_settings: boolean,
  lang: string,
}

export type Preference = keyof Preferences;

const defaults: Preferences = {
  learner_mode: true,
  enable_sounds: true,
  magnify_cards: true,
  show_alerts: true,
  lang: 'en',

  hide_hand: false,
  hide_awards_and_milestones: false,
  show_milestone_details: true,
  show_award_details: true,
  hide_top_bar: false,
  small_cards: false,
  remove_background: false,
  hide_active_cards: false,
  hide_automated_cards: false,
  hide_event_cards: false,
  hide_tile_confirmation: false,
  hide_discount_on_cards: false,
  hide_animated_sidebar: false,

  symbol_overlay: false,
  animated_title: true,

  experimental_ui: false,
  desktop_ui: true,
  desktop_animations: true,
  map_3d: false,
  debug_view: false,

  remember_create_game_settings: false,
};

/** What the player asked of the operating system or browser. */
function prefersReducedMotion(): boolean {
  // jsdom has no `matchMedia`.
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

export class PreferencesManager {
  public static INSTANCE = new PreferencesManager();
  private readonly _values: Preferences;

  public static resetForTest() {
    this.INSTANCE = new PreferencesManager();
  }

  private constructor() {
    // Reactive so components update when preferences change, without a page refresh.
    this._values = reactive({...defaults, desktop_animations: !prefersReducedMotion()});
    for (const key of Object.keys(defaults) as Array<Preference>) {
      const value = safeLocalStorage.getItem(key);
      if (value) {
        this._set(key, value);
      }
    }
  }

  private _set(key: Preference, val: string | boolean) {
    if (key === 'lang') {
      this._values.lang = String(val);
    } else {
      this._values[key] = typeof(val) === 'boolean' ? val : (val === '1');
    }
  }

  // Making this Readonly means that it's Typescript-impossible to
  // set preferences through the fields themselves.
  values(): Readonly<Preferences> {
    return this._values;
  }

  set(name: Preference, val: string | boolean, setOnChange = false): void {
    // Don't set values if nothing has changed.
    if (setOnChange && this._values[name] === val) {
      return;
    }
    this._set(name, val);
    if (name === 'lang') {
      safeLocalStorage.setItem(name, this._values.lang);
    } else {
      safeLocalStorage.setItem(name, val ? '1' : '0');
    }
  }
}

export function getPreferences(): Readonly<Preferences> {
  return PreferencesManager.INSTANCE.values();
}
