import {PolicyId} from '@/common/turmoil/Types';

/**
 * The policies that let players take an action while their party rules.
 *
 * `kp03` is not one of them, because it changes the price of the heat conversion instead. The server doesn't send
 * which policies are actions, so `tests/client-contract/PolicyActions.spec.ts` compares this with the server's.
 */
export const POLICY_ACTIONS: ReadonlySet<PolicyId> = new Set<PolicyId>(['mp04', 'sp01', 'up02', 'up03', 'kp01', 'rp03', 'gp04']);
