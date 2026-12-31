let queue = [];
let nextId = 0;
const listeners = new Set();

export function subscribeAlerts(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const currentAlert = () => queue[0] ?? null;

function enqueue(message, type, resolve) {
  const item = { id: ++nextId, message: String(message), type, resolve };
  if (type !== "success" && currentAlert()?.type === "success") queue.unshift(item);
  else queue.push(item);
  listeners.forEach(listener => listener());
}

export function notify(message, type = "info") {
  enqueue(message, type);
}

export function confirmAction(message) {
  return new Promise(resolve => enqueue(message, "confirm", resolve));
}

export function clearAlerts() {
  const pending = queue;
  queue = [];
  pending.forEach(item => item.resolve?.(false));
  listeners.forEach(listener => listener());
}

export function closeAlert(id, confirmed = false) {
  if (currentAlert()?.id !== id) return;
  const item = queue.shift();
  item.resolve?.(confirmed);
  listeners.forEach(listener => listener());
}
