import { useEffect, useRef, useState } from "react";
import { importLibrary, setOptions } from "@googlemaps/js-api-loader";
import "./DisasterMap.css";

const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
if (apiKey) setOptions({ key: apiKey, v: "weekly" });

export default function DisasterMap() {
const mapRef = useRef(null);
const [error, setError] = useState("");

useEffect(() => {
if (!apiKey) return;
let cancelled = false;

importLibrary("maps")
    .then(({ Map }) => {
    if (cancelled || !mapRef.current) return;
    new Map(mapRef.current, {
        center: { lat: 20, lng: 0 },
        zoom: 2,
        streetViewControl: false,
    });
    })
    .catch(() => {
    if (!cancelled) setError("Google Maps could not load. Please refresh to try again.");
    });

return () => {
    cancelled = true;
};
}, []);

return (
<section className="disaster-map" aria-labelledby="disaster-map-title">
    <h1 id="disaster-map-title">Disaster Map</h1>
    <p className="disaster-map-description">
    Explore the world map. Live disaster reports and supply requests are not connected yet.
    </p>
    {!apiKey && <p role="alert">Add VITE_GOOGLE_MAPS_API_KEY to .env.local and restart the development server.</p>}
    {error && <p role="alert">{error}</p>}
    {apiKey && <div ref={mapRef} className="disaster-map-frame" aria-label="Google world map" />}
    <p className="disaster-map-link">
    <a href="https://www.google.com/maps/@20,0,2z" target="_blank" rel="noopener noreferrer">
        Open a larger map
    </a>
    </p>
</section>
);
}
