// Parcels are pushed: { ready: 3 }. Fewer than before = they were handed over.
export function receive(reading, { memory, event }) {
    if (memory.ready > reading.ready) event("shipped", { parcels: memory.ready - reading.ready });
    memory.ready = reading.ready;
    return reading;
}
