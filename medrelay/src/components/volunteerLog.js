function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[character]);
}

function formatDate(timestamp, timeZone) {
    const date = timestamp?.toDate?.();
    if (!(date instanceof Date) || !Number.isFinite(date.getTime())) return "Not recorded";
    return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone }).format(date);
}

export function buildVolunteerLog(records, volunteer, timeZone, generatedAt = new Date()) {
    const completed = records.filter((record) => record.status === "completed");
    const rows = completed.map((record, index) => `<tr><td>${index + 1}</td><td>${escapeHtml(record.shiftTitle || "Volunteer shift")}</td><td>${escapeHtml(formatDate(record.signedUpAt, timeZone))}</td><td>${escapeHtml(formatDate(record.completedAt, timeZone))}</td></tr>`).join("");
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>MedRelay - Completed volunteer log</title><style>
    * { box-sizing: border-box; } body { max-width: 1000px; margin: 40px auto; padding: 0 24px; color: #243f4b; font: 14px/1.6 Arial, sans-serif; } h1 { font-size: 28px; margin-bottom: 8px; } .brand { color: #326d79; font-weight: bold; letter-spacing: 2px; } .meta { padding: 16px 0; border-top: 2px solid #326d79; } .meta p { margin: 4px 0; } table { width: 100%; border-collapse: collapse; table-layout: fixed; } th, td { padding: 12px; border: 1px solid #cedce0; text-align: left; vertical-align: top; overflow-wrap: anywhere; } th { background: #edf5f4; } th:first-child { width: 7%; } th:nth-child(2) { width: 37%; } footer { margin-top: 24px; color: #526b76; font-size: 12px; } @page { size: auto; margin: 16mm; } @media print { body { margin: 0; padding: 0; max-width: none; font-size: 11px; } thead { display: table-header-group; } tr { break-inside: avoid; } h1 { font-size: 24px; } }
    </style></head><body><p class="brand">MEDRELAY</p><h1>Completed volunteer log</h1><div class="meta"><p><strong>Volunteer:</strong> ${escapeHtml(volunteer.displayName || volunteer.email || "MedRelay volunteer")}</p><p><strong>Completed shifts:</strong> ${completed.length}</p><p><strong>Generated:</strong> ${escapeHtml(new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone }).format(generatedAt))}</p><p><strong>Time zone:</strong> ${escapeHtml(timeZone)}</p></div><table><thead><tr><th>#</th><th>Shift</th><th>Signed up</th><th>Completed</th></tr></thead><tbody>${rows}</tbody></table><footer>Completion status reflects the volunteer’s MedRelay records at the time of export. This log is not a certification of service hours.</footer></body></html>`;
}

export function printVolunteerLog(html) {
    const preview = window.open("", "_blank");
    if (!preview) throw new Error("Allow pop-ups for this site, then select Save log again.");
    preview.opener = null;
    preview.document.open();
    preview.document.write(html);
    preview.document.close();
    preview.focus();
    preview.setTimeout(() => { if (!preview.closed) preview.print(); }, 250);
}
