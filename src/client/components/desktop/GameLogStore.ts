import {shallowReactive} from 'vue';
import {fetchLogs} from '@/client/utils/fetchLogs';
import {LogMessage} from '@/common/logs/LogMessage';
import {ParticipantId} from '@/common/Types';

/**
 * The game log, by generation, as one participant may see it.
 *
 * Everything that shows the log shares one instance. `fetchLogs` cancels its previous request, so separate readers
 * would cancel each other. For the same reason, requests here never overlap.
 */
export class GameLogStore {
  private readonly logs = shallowReactive(new Map<number, ReadonlyArray<LogMessage>>());
  /** Generations to request, in order. */
  private readonly wanted = new Set<number>();
  /** Generations that were over when requested, so their log no longer changes. */
  private readonly complete = new Set<number>();
  private currentGeneration = 0;
  private isLoading = false;

  public constructor(private readonly id: ParticipantId) {}

  /** The log of `generation`, oldest message first. `undefined` until it arrives. */
  public get(generation: number): ReadonlyArray<LogMessage> | undefined {
    return this.logs.get(generation);
  }

  /** Requests the log of the current generation. Call it once for every change in the game, not once per reader. */
  public update(currentGeneration: number): void {
    this.currentGeneration = currentGeneration;
    this.request(currentGeneration);
  }

  /**
   * Requests the log of an earlier generation, unless it is already here or on its way.
   *
   * Does nothing for the current generation, which `update` takes care of.
   */
  public load(generation: number): void {
    if (generation < this.currentGeneration && !this.complete.has(generation)) {
      this.request(generation);
    }
  }

  private async request(generation: number): Promise<void> {
    this.wanted.add(generation);
    if (this.isLoading) {
      return;
    }
    this.isLoading = true;
    // Also visits the generations added while a request is under way.
    for (const next of this.wanted) {
      this.wanted.delete(next);
      if (next < this.currentGeneration) {
        this.complete.add(next);
      }
      const messages = await fetchLogs(this.id, next);
      if (messages !== undefined) {
        this.logs.set(next, messages);
      } else {
        // Keeps the messages from before, if any, and lets `load` try again.
        this.complete.delete(next);
      }
    }
    this.isLoading = false;
  }
}
