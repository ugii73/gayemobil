type Listener = () => void;
const listeners = new Set<Listener>();

export function notifySaleRecorded() {
  listeners.forEach((listener) => listener());
}

export function subscribeToSales(listener: Listener): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
