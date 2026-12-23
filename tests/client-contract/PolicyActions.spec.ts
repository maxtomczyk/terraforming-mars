import {expect} from 'chai';
import {POLICY_ACTIONS} from '@/client/components/desktop/PolicyActions';
import {IPolicy} from '@/server/turmoil/Policy';
import {ALL_PARTIES} from '@/server/turmoil/Turmoil';

/**
 * Checks that the desktop screen knows which policies are actions on the server.
 *
 * When the test fails because a policy of the server changed, update `POLICY_ACTIONS` to match.
 */
describe('PolicyActions contract', () => {
  it('has the same actions', () => {
    const policies: ReadonlyArray<IPolicy> = Object.values(ALL_PARTIES).flatMap((Party) => new Party().policies);
    const actions = policies.filter((policy) => policy.canAct !== undefined).map((policy) => policy.id);

    // `TurmoilHandler.partyAction` skips `kp03` too.
    expect([...POLICY_ACTIONS, 'kp03']).to.have.members(actions);
  });
});
