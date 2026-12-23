/** A view of the side panel, opened from the navigation rail. */
export type PanelTab = 'now' | 'cards' | 'actions' | 'colonies' | 'politics' | 'goals' | 'players';

/**
 * A part of a tab that a shortcut leads to, instead of the part that the tab usually starts with.
 *
 * `cardActions` and `greenery`, the choice of a space for one, are parts of `actions`. `log` is part of `players`.
 */
export type PanelStart = 'cardActions' | 'greenery' | 'log';

/** English names of the tabs, used on the rail and as the panel's heading. */
export const PANEL_TAB_NAMES: Readonly<Record<PanelTab, string>> = {
  now: 'Now',
  cards: 'Cards',
  actions: 'Actions',
  colonies: 'Colonies',
  politics: 'Politics',
  goals: 'Goals',
  players: 'Players',
};
