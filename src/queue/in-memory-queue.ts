import type { NegotiationJob } from "../domain/webhook.js";

export type InMemoryQueue = {
  enqueue(job: NegotiationJob): void;
  dequeue(): NegotiationJob | undefined;
  size(): number;
};

export function createInMemoryQueue(): InMemoryQueue {
  const jobs: NegotiationJob[] = [];

  return {
    enqueue(job) {
      jobs.push(job);
    },
    dequeue() {
      return jobs.shift();
    },
    size() {
      return jobs.length;
    }
  };
}
