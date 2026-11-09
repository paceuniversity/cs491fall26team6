// Supply coordinates: location.latitude / location.longitude (also supports a
// Firestore GeoPoint). Distances are straight-line miles, not driving distances.
export function distanceInMiles(origin, location) {
    const valid = (point) => point &&
        Number.isFinite(point.latitude) && Math.abs(point.latitude) <= 90 &&
        Number.isFinite(point.longitude) && Math.abs(point.longitude) <= 180;
    if (!valid(origin) || !valid(location)) return null;

    const radians = (degrees) => degrees * Math.PI / 180;
    const latDelta = radians(location.latitude - origin.latitude);
    const lonDelta = radians(location.longitude - origin.longitude);
    const a = Math.sin(latDelta / 2) ** 2 +
        Math.cos(radians(origin.latitude)) * Math.cos(radians(location.latitude)) *
        Math.sin(lonDelta / 2) ** 2;
    return 3958.8 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, a))));
}

export function filterSupplies(supplies, { search = "", type = "", minQuantity = "", maxDistance = "", origin = null } = {}) {
    const term = search.trim().toLowerCase();
    return supplies.map((supply) => ({
        ...supply,
        distanceMiles: distanceInMiles(origin, supply.location),
    })).filter((supply) => {
        const count = Number(supply.count);
        return typeof supply.name === "string" &&
            supply.name.toLowerCase().includes(term) &&
            (!type || supply.type === type) &&
            Number.isFinite(count) && count > 0 &&
            (minQuantity === "" || count >= Number(minQuantity)) &&
            (maxDistance === "" || (supply.distanceMiles !== null && supply.distanceMiles <= Number(maxDistance)));
    });
}
