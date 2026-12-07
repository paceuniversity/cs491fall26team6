//stock status shared by the inventory page and the donation report.

export const EXPIRING_SOON_DAYS = 90;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

//ordered from most to least urgent, which is also the sort order for the Status column
export const STATUSES = [
    { label: 'Expired', bg: 'danger' },
    { label: 'Out of Stock', bg: 'dark' },
    { label: 'Expiring Soon', bg: 'warning', text: 'dark' },
    { label: 'Low Stock', bg: 'info', text: 'dark' },
    { label: 'In Stock', bg: 'success' },
];

//T00:00:00 keeps the date in local time
export function parseDate(dateString) {
    return new Date(`${dateString}T00:00:00`);
}

export function getStatusRank(label) {
    return STATUSES.findIndex((status) => status.label === label);
}

// Each item gets one status: the most urgent one that applies
export function getStatus(item) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const daysLeft = (parseDate(item.expirationDate) - today) / MS_PER_DAY;

    if (daysLeft < 0) return 'Expired';
    if (item.count === 0) return 'Out of Stock';
    if (daysLeft <= EXPIRING_SOON_DAYS) return 'Expiring Soon';
    if (item.count < item.minCount) return 'Low Stock';
    return 'In Stock';
}
