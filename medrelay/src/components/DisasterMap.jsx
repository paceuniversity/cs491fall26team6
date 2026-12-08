import { importLibrary, setOptions } from "@googlemaps/js-api-loader";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Card, ListGroup } from "react-bootstrap";
import { Link } from "react-router-dom";
import "./DisasterMap.css";
// Load the Google Maps API key from the environment variable. This is set in .env.local and not committed to source control.
const PAGE_SIZE = 100;
const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
if (apiKey) 
setOptions({ key: apiKey, v: "weekly" });

function DisasterMap() {
    const mapRef = useRef(null);
    const googleMapRef = useRef(null);
    const markersRef = useRef(new Map());
    const listRef = useRef(null);
    const listItemsRef = useRef(new Map());
    const [selectedDisasterId, setSelectedDisasterId] = useState(null);
    const locationRequestRef = useRef(false);
    const [locating, setLocating] = useState(false);
    const [page, setPage] = useState(0);
    const [mapTools, setMapTools] = useState(null);
    const [error, setError] = useState("");
    const [reports, setReports] = useState(null);
    const [reportStatus, setReportStatus] = useState("Loading updated reports…");
    const [loading, setLoading] = useState(true);
    const [refreshCount, setRefreshCount] = useState(0);
    const [filter, setFilter] = useState("all");
    const matchingDisasters = useMemo(() => reports?.disasters.filter(
        (event) => filter === "all" || event.isCurrent
    ) || [], [reports, filter]);
    const pageCount = Math.max(1, Math.ceil(matchingDisasters.length / PAGE_SIZE));
    const currentPage = Math.min(page, pageCount - 1);
    const visibleDisasters = useMemo(() => matchingDisasters.slice(
        currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE
    ), [matchingDisasters, currentPage]);
    const visibleCount = visibleDisasters.length;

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

// Preserve the previous results if NASA EONET fails.
useEffect(() => {
if (!apiKey) return;
const controller = new AbortController();
async function loadReports() {
    let failureMessage = "Could not load disaster reports.";
    try {
        setReportStatus("Loading NASA EONET reports…");
        const response = await fetch("/api/disasters", { signal: controller.signal, cache: "no-store" });
        if (!response.ok) {
            failureMessage = response.status === 504
                ? "NASA EONET timed out. Google Maps loads separately."
                : "NASA EONET is unavailable. Google Maps loads separately.";
            throw new Error("Reports unavailable");
        }
        const data = await response.json();
        if (!Array.isArray(data.disasters) || !data.range?.from || !data.range?.to) {
            throw new Error("Invalid reports");
        }
        if (controller.signal.aborted) return;
        setReports({ ...data, refreshedAt: new Date(data.fetchedAt) });
        setReportStatus(data.coverage);
    } catch {
        if (!controller.signal.aborted) {
            setReportStatus(`${failureMessage} Disaster pins could not be updated. Any previously loaded results remain on the map. Try Refresh reports again.`);
        }
    } finally {
        if (!controller.signal.aborted) setLoading(false);
    }
}
loadReports();
return () => controller.abort();
}, [refreshCount]);

// Keep both map markers and list cards bounded to the selected results page.
useEffect(() => {
if (!mapTools) return;
const { map, InfoWindow, AdvancedMarkerElement } = mapTools;
const infoWindow = new InfoWindow();
markersRef.current = new Map();
const markers = visibleDisasters.map((event) => {
    const marker = new AdvancedMarkerElement({
        map,
        position: { lat: event.latitude, lng: event.longitude },
        title: event.title,
    });
    markersRef.current.set(event.id, marker);
    marker.addListener("click", () => {
        setSelectedDisasterId(event.id);
        const list = listRef.current;
        const item = listItemsRef.current.get(event.id);
        if (list && item) {
        // Scroll only the results panel so tapping a pin keeps the map in view.
        list.scrollTo({
            top: list.scrollTop + item.getBoundingClientRect().top - list.getBoundingClientRect().top,
            behavior: "instant",
        });
        }
        const content = document.createElement("div");
        const title = document.createElement("strong");
        title.textContent = event.title;
        const details = document.createElement("p");
        details.textContent = `${event.source} · ${event.location}. ${event.statusLabel}.`;
        const dates = document.createElement("p");
        dates.textContent = `Event date: ${event.eventDate?.slice(0, 10) || "Unknown"}. Latest source timestamp: ${event.updatedAt?.slice(0, 10) || "Unknown"}.`;
        const needs = document.createElement("p");
        needs.textContent = "Help needed: unverified. Check recent reports or contact a responding NGO before planning support.";
        const link = document.createElement("a");
        link.href = event.sourceUrl;
        link.textContent = `View ${event.source} record`;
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
}, [mapTools, visibleDisasters]);

// Pan and zoom the map to a disaster's pin when its list item is activated.
function focusDisaster(event) {
setSelectedDisasterId(event.id);
if (!googleMapRef.current) return;
googleMapRef.current.moveCamera({ center: { lat: event.latitude, lng: event.longitude }, zoom: 6 });
const marker = markersRef.current.get(event.id);
if (marker && window.google?.maps?.event) {
    window.google.maps.event.trigger(marker, "click");
}
}

function useCurrentLocation() {
if (locationRequestRef.current) return;
if (!navigator.geolocation) {
    setError("Your browser does not support location access.");
    return;
}
if (!googleMapRef.current) {
    setError("Please wait for the map to load.");
    return;
}
setError("");
const map = googleMapRef.current;
locationRequestRef.current = true;
setLocating(true);
navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
        locationRequestRef.current = false;
        if (googleMapRef.current !== map) return;
        setLocating(false);
        // Update the camera once, without animating through thousands of locations.
        map.moveCamera({ center: { lat: coords.latitude, lng: coords.longitude }, zoom: 14 });
    },
    () => {
        locationRequestRef.current = false;
        if (googleMapRef.current !== map) return;
        setLocating(false);
        setError("Could not access your location. Check browser permissions.");
    },
    { timeout: 10000, maximumAge: 60000, enableHighAccuracy: false }
);
}

function changePage(nextPage) {
    setPage(nextPage);
    setSelectedDisasterId(null);
    listRef.current?.scrollTo({ top: 0, behavior: "instant" });
}

return (
<section className="disaster-map" aria-labelledby="disaster-map-title">
    <h1 id="disaster-map-title">Disasters in the Past Six Months</h1>
    <p className="disaster-map-description">
    Explore current and past natural events from NASA EONET. An event ending does not mean recovery is complete.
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
        <select value={filter} onChange={(event) => { setFilter(event.target.value); changePage(0); }}>
            <option value="all">{reports?.partial ? "Available events (limited results)" : "All events in the past six months"}</option>
            <option value="current">Open NASA EONET events</option>
        </select>
        </label>
        <button type="button" onClick={useCurrentLocation} disabled={locating || !mapTools}>
            {locating ? "Finding your location…" : "Use my location"}
        </button>
    </div>
    <p role="status">{reportStatus}</p>
    {reports && <p>
        {matchingDisasters.length} matching events · Date range: {reports.range.from} to {reports.range.to}
        {" · "}Last refreshed: {reports.refreshedAt.toLocaleString()}
        {visibleCount === 0 && " · No matching events in these results."}
    </p>}
    {matchingDisasters.length > 0 && <nav className="disaster-map-pagination" aria-label="Disaster results pages">
        <button type="button" disabled={currentPage === 0} onClick={() => changePage(currentPage - 1)}>Previous</button>
        <span role="status">
            Showing {currentPage * PAGE_SIZE + 1}–{currentPage * PAGE_SIZE + visibleCount} of {matchingDisasters.length} locations on the map and in the list
            {" · "}Page {currentPage + 1} of {pageCount}
        </span>
        <button type="button" disabled={currentPage + 1 >= pageCount} onClick={() => changePage(currentPage + 1)}>Next</button>
    </nav>}
    <div className="disaster-map-layout">
        <div ref={mapRef} className="disaster-map-frame" aria-label="Google disaster map" />
        <Card className="disaster-list" aria-label="Worldwide disaster list">
        <Card.Header as="h2" className="disaster-list-title">Worldwide disasters</Card.Header>
        {visibleCount === 0
            ? <Card.Body className="disaster-list-empty">{loading ? "Loading disaster reports…" : !reports ? "Disaster reports could not load. Try Refresh reports." : "No matching events in these results."}</Card.Body>
            : <ListGroup ref={listRef} variant="flush" className="disaster-list-group">
            {visibleDisasters.map((event) => (
                <ListGroup.Item
                    key={event.id}
                    ref={(node) => {
                        if (node) listItemsRef.current.set(event.id, node);
                        else listItemsRef.current.delete(event.id);
                    }}
                    className={`disaster-list-item${selectedDisasterId === event.id ? " disaster-list-item-selected" : ""}`}
                >
                <button
                    type="button"
                    className="disaster-list-focus"
                    aria-pressed={selectedDisasterId === event.id}
                    onClick={() => focusDisaster(event)}
                    title="Show this event on the map"
                >
                    <span className="disaster-list-name">{event.title}</span>
                    <span className="disaster-list-meta">
                    {event.source} · {event.location}
                    {event.isCurrent ? " · Open" : ""}
                    </span>
                    {event.eventDate && (
                    <span className="disaster-list-date">Event date {event.eventDate.slice(0, 10)}</span>
                    )}
                </button>
                <div className="disaster-list-actions">
                    <Button
                    as={Link}
                    to="/ngo"
                    state={{ disaster: event }}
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
    Data: <a href="https://eonet.gsfc.nasa.gov/" target="_blank" rel="noopener noreferrer">NASA EONET</a>.
    </p>
</section>
);


}
export default DisasterMap;
