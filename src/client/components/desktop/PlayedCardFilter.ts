/** A kind of played cards. Every card passes exactly one filter besides `all`. */
export type PlayedCardFilter = 'all' | 'action' | 'permanent' | 'event';

/** The names of the filters, in English. */
export const PLAYED_CARD_FILTER_NAMES: Readonly<Record<PlayedCardFilter, string>> = {
  all: 'All',
  action: 'With action',
  permanent: 'Permanent',
  event: 'Events',
};
