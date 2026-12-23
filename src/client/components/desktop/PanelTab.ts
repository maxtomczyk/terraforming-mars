/** A view of the side panel, opened from the navigation rail. */
export type PanelTab = 'now' | 'cards' | 'actions' | 'colonies' | 'politics' | 'goals' | 'players';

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
