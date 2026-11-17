const GDACS_URL =
  "https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?pagesize=100";

// Vercel serves this handler at /api/disasters.
export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Only GET requests are supported." });
  }

  try {
    const response = await fetch(GDACS_URL, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) throw new Error("GDACS request failed.");

    const data = await response.json();
    if (data.type !== "FeatureCollection" || !Array.isArray(data.features)) {
      throw new Error("Unexpected GDACS response.");
    }

    const disasters = [];
    const seen = new Set();

    for (const feature of data.features) {
      const geometry = feature?.geometry;
      const details = feature?.properties;
      if (geometry?.type !== "Point" || !Array.isArray(geometry.coordinates)) continue;
      if (!details?.eventtype || details.eventid == null) continue;

      // GeoJSON uses [longitude, latitude], unlike Google's { lat, lng }.
      const [longitude, latitude] = geometry.coordinates;
      if (
        !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
        Math.abs(latitude) > 90 || Math.abs(longitude) > 180
      ) continue;

      const id = `${details.eventtype}-${details.eventid}`;
      if (seen.has(id)) continue;
      seen.add(id);

      // Build a trusted source link rather than returning upstream HTML.
      const sourceUrl = new URL("https://www.gdacs.org/report.aspx");
      sourceUrl.searchParams.set("eventtype", details.eventtype);
      sourceUrl.searchParams.set("eventid", details.eventid);
      if (details.episodeid != null) {
        sourceUrl.searchParams.set("episodeid", details.episodeid);
      }

      disasters.push({
        id,
        title: details.name || details.eventname || "Disaster alert",
        disasterType: details.eventtype,
        country: details.country || "Unknown",
        alertLevel: details.alertlevel || "Unknown",
        latitude,
        longitude,
        eventDate: details.fromdate || null,
        endDate: details.todate || null,
        updatedAt: details.datemodified || null,
        sourceUrl: sourceUrl.toString(),
        status: "disaster-alert",
        medicalNeedsStatus: "unverified",
      });
    }

    // Cache successful results for five minutes on Vercel.
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=300");
    return res.status(200).json({
      source: "Global Disaster Awareness and Coordination System, GDACS",
      fetchedAt: new Date().toISOString(),
      coverage: "Latest GDACS results, up to 100 events; not a complete worldwide inventory.",
      count: disasters.length,
      disasters,
    });
  } catch (error) {
    const timedOut = error.name === "TimeoutError" || error.name === "AbortError";
    res.setHeader("Cache-Control", "no-store");
    return res.status(timedOut ? 504 : 502).json({
      error: timedOut
        ? "GDACS took too long to respond. Please try again."
        : "Disaster reports are temporarily unavailable. Please try again later.",
    });
  }
}
