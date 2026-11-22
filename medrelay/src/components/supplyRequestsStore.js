let requests = [];
const listeners = new Set();

export function getSupplyRequests() {
    return requests;
}

export function subscribeToSupplyRequests(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export function createSupplyRequest({ name, quantity, urgency }) {
    const rank = { high: 0, medium: 1, low: 2 };
    requests = [{
        id: crypto.randomUUID(),
        name: name.trim(), quantity, urgency, status: "pending",
        createdAt: new Date(),
    }, ...requests].sort((a, b) => rank[a.urgency] - rank[b.urgency]);
    listeners.forEach((listener) => listener());
}
