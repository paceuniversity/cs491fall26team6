import { importLibrary, setOptions } from "@googlemaps/js-api-loader";
import { useEffect, useRef, useState } from "react";
import { Button, Card, ListGroup } from "react-bootstrap";
import { Link } from "react-router-dom";
import "./DisasterMap.css";
// Load the Google Maps API key from the environment variable. This is set in .env.local and not committed to source control.
const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
if (apiKey) 
setOptions({ key: apiKey, v: "weekly" });

function DisasterMap() {
    const mapRef = useRef(null);
    const googleMapRef = useRef(null);
    const markersRef = useRef(new Map());
    const [mapTools, setMapTools] = useState(null);
    const [error, setError] = useState("");
    const [reports, setReports] = useState(null);
    const [reportStatus, setReportStatus] = useState("Loading updated reports…");
    const [loading, setLoading] = useState(true);
    const [refreshCount, setRefreshCount] = useState(0);
    const [filter, setFilter] = useState("all");
//using useEffect to load Google Maps API --> empty dependency array
useEffect(() => {
if (!apiKey) return;
let cancelled = false;
Promise.all([importLibrary("maps"), importLibrary("marker")])
    .then(([{ Map, InfoWindow }, { AdvancedMarkerElement }]) => {
    if (cancelled || !mapRef.current) return;
    const map = new Map(mapRef.current, {
        center: { lat: 20, lng: 0 },
        zoom: 2,
        streetViewControl: false,
        mapId: import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID",
    });
    googleMapRef.current = map;
    setMapTools({ map, InfoWindow, AdvancedMarkerElement });
    })
    .catch(() => {
    if (!cancelled) setError("Google Maps could not load. Please reload the page.");
    });
return () => {
    cancelled = true;
    googleMapRef.current = null;
};
}, []);

// Fetch every page. Only replace the previous results after a complete load.
useEffect(() => {
if (!apiKey) return;
const controller = new AbortController();
async function loadReports() {
    const events = new Map();
    const pageKeys = new Set();
    let range;
    try {
    for (let page = 1; ; page += 1) {
        setReportStatus(`Loading past-year reports: page ${page}…`);
        const query = new URLSearchParams({ page: String(page) });
        if (range) query.set("to", range.to);
        const response = await fetch(`/api/disasters?${query}`, {
        signal: controller.signal,
        cache: "no-store",
        });
        if (!response.ok) throw new Error("Reports unavailable");
        const data = await response.json();
        if (!Array.isArray(data.disasters) || typeof data.hasMore !== "boolean") {
        throw new Error("Invalid reports");
        }
        if (controller.signal.aborted) return;
        if (data.pageKey && pageKeys.has(data.pageKey)) {
        throw new Error("GDACS repeated a page");
        }
        pageKeys.add(data.pageKey);
        range = data.range;
        for (const event of data.disasters) {
        const previous = events.get(event.id);
        if (!previous || (event.updatedAt || "") > (previous.updatedAt || "")) {
            events.set(event.id, event);
        }
        }
        if (!data.hasMore) break;
    }
    setReports({ disasters: [...events.values()], range, refreshedAt: new Date() });
    setReportStatus("All available pages loaded. GDACS coverage may be incomplete.");
    } catch {
    if (!controller.signal.aborted) {
        setReportStatus("Could not load all reports. Any previously loaded results remain on the map. Try Refresh reports again.");
    }
    } finally {
    if (!controller.signal.aborted) setLoading(false);
    }
}
loadReports();
return () => controller.abort();
}, [refreshCount]);

// Replace markers whenever the loaded reports or selected filter change.
useEffect(() => {
if (!mapTools || !reports) return;
const { map, InfoWindow, AdvancedMarkerElement } = mapTools;
const infoWindow = new InfoWindow();
markersRef.current = new Map();
const markers = reports.disasters
    .filter((event) => filter === "all" || event.isCurrent)
    .map((event) => {
    const marker = new AdvancedMarkerElement({
        map,
        position: { lat: event.latitude, lng: event.longitude },
        title: event.title,
    });
    markersRef.current.set(event.id, marker);
    marker.addListener("click", () => {
        const content = document.createElement("div");
        const title = document.createElement("strong");
        title.textContent = event.title;
        const details = document.createElement("p");
        details.textContent = `${event.country} · ${event.alertLevel} alert. ${event.isCurrent ? "Marked current by GDACS." : "Not marked current by GDACS; recovery needs may remain."}`;
        const dates = document.createElement("p");
        dates.textContent = `Started: ${event.eventDate?.slice(0, 10) || "Unknown"}. Last report update: ${event.updatedAt?.slice(0, 10) || "Unknown"}.`;
        const needs = document.createElement("p");
        needs.textContent = "Help needed: unverified. Check recent reports or contact a responding NGO before planning support.";
        const link = document.createElement("a");
        link.href = event.sourceUrl;
        link.textContent = "Read GDACS report";
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        content.append(title, details, dates, needs, link);
        infoWindow.setContent(content);
        infoWindow.open({ map, anchor: marker });
    });
    return marker;
    });
return () => {
    infoWindow.close();
    markers.forEach((marker) => { marker.map = null; });
    markersRef.current = new Map();
};
}, [mapTools, reports, filter]);

// Pan and zoom the map to a disaster's pin when its list item is activated.
function focusDisaster(event) {
if (!googleMapRef.current) return;
googleMapRef.current.setCenter({ lat: event.latitude, lng: event.longitude });
googleMapRef.current.setZoom(6);
const marker = markersRef.current.get(event.id);
if (marker && window.google?.maps?.event) {
    window.google.maps.event.trigger(marker, "click");
}
}

function useCurrentLocation() {
if (!navigator.geolocation) {
    setError("Your browser does not support location access.");
    return;
}
if (!googleMapRef.current) {
    setError("Please wait for the map to load.");
    return;
}
setError("");
navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
    googleMapRef.current?.setCenter({ lat: coords.latitude, lng: coords.longitude });
    googleMapRef.current?.setZoom(14);
    },
    () => {
    if (googleMapRef.current) setError("Could not access your location. Check browser permissions.");
    },
    { timeout: 10000 }
);
}

const visibleDisasters = reports?.disasters.filter((event) => filter === "all" || event.isCurrent) || [];
const visibleCount = visibleDisasters.length;

return (
<section className="disaster-map" aria-labelledby="disaster-map-title">
    <h1 id="disaster-map-title">Disasters in the Past Year</h1>
    <p className="disaster-map-description">
    Explore current and past GDACS events. An event ending does not mean recovery is complete.
    Medical-supply needs remain unverified until confirmed by recent reports or an NGO.
    </p>
    {!apiKey && <p role="alert">Add VITE_GOOGLE_MAPS_API_KEY to .env.local and restart the development server.</p>}
    {error && <p role="alert">{error}</p>}
    {apiKey && <>
    <div className="disaster-map-controls">
        <button type="button" onClick={() => { setLoading(true); setRefreshCount((count) => count + 1); }} disabled={loading}>
        {loading ? "Loading reports…" : "Refresh reports"}
        </button>
        <label>
        Show {" "}
        <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="all">All past-year events</option>
            <option value="current">Current events in past-year results</option>
        </select>
        </label>
        <button type="button" onClick={useCurrentLocation}>Use my location</button>
    </div>
    <p role="status">{reportStatus}</p>
    {reports && <p>
        {visibleCount} events shown · Date range: {reports.range.from} to {reports.range.to}
        {" · "}Last refreshed: {reports.refreshedAt.toLocaleString()}
        {visibleCount === 0 && " · No matching events in these results."}
    </p>}
    <div className="disaster-map-layout">
        <div ref={mapRef} className="disaster-map-frame" aria-label="Google disaster map" />
        <Card className="disaster-list" aria-label="Worldwide disaster list">
        <Card.Header as="h2" className="disaster-list-title">Worldwide disasters</Card.Header>
        {visibleCount === 0
            ? <Card.Body className="disaster-list-empty">No matching events in these results.</Card.Body>
            : <ListGroup variant="flush" className="disaster-list-group">
            {visibleDisasters.map((event) => (
                <ListGroup.Item key={event.id} className="disaster-list-item">
                <button
                    type="button"
                    className="disaster-list-focus"
                    onClick={() => focusDisaster(event)}
                    title="Show this event on the map"
                >
                    <span className="disaster-list-name">{event.title}</span>
                    <span className="disaster-list-meta">
                    {event.country || "Unknown location"}
                    {event.alertLevel ? ` · ${event.alertLevel} alert` : ""}
                    {event.isCurrent ? " · Current" : ""}
                    </span>
                    {event.eventDate && (
                    <span className="disaster-list-date">Started {event.eventDate.slice(0, 10)}</span>
                    )}
                </button>
                <div className="disaster-list-actions">
                    <Button
                    as={Link}
                    to="/ngo"
                    state={{ disaster: {
                        title: event.title,
                        country: event.country,
                        alertLevel: event.alertLevel,
                        eventDate: event.eventDate,
                        latitude: event.latitude,
                        longitude: event.longitude,
                    } }}
                    size="sm"
                    variant="primary"
                    >
                    View details
                    </Button>
                </div>
                </ListGroup.Item>
            ))}
            </ListGroup>}
        </Card>
    </div>
    </>}
    <p className="disaster-map-link">
    Data: <a href="https://www.gdacs.org/" target="_blank" rel="noopener noreferrer">Global Disaster Awareness and Coordination System, GDACS</a>.
    </p>
</section>
);


}
export default DisasterMap;