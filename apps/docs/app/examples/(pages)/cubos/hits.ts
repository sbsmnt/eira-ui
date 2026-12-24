import type { TrackId } from "./kits";

type Listener = (id: TrackId, step: number) => void;

/** Tells whoever listens that a sound was played, without drawing the page again for each one. */
export function createHits() {
  const listeners = new Set<Listener>();
  return {
    listen(listener: Listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    send(id: TrackId, step: number) {
      for (const listener of listeners) listener(id, step);
    },
  };
}

export type Hits = ReturnType<typeof createHits>;
