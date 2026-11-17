import { useEffect, useRef, useState } from "react";
import { importLibrary, setOptions } from "@googlemaps/js-api-loader";
import "./DisasterMap.css";

const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
if (apiKey) setOptions({ key: apiKey, v: "weekly" });

export default function DisasterMap() {
const mapRef = useRef(null);
const googleMapRef = useRef(null);
const [error, setError] = useState("");

useEffect(() => {
if (!apiKey) return;
let cancelled = false;

importLibrary("maps")
    .then(({ Map }) => {
    if (cancelled || !mapRef.current) return;
    googleMapRef.current = new Map(mapRef.current, {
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
    googleMapRef.current = null;
};
}, []);

function useCurrentLocation() {
    if (!navigator.geolocation) {
        setError("Your browser does not support location access.");
        return;
    }

    if (!googleMapRef.current) {
        setError("Please wait for the map to load, then try again.");
        return;
    }

    setError("");
    navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
            googleMapRef.current?.setCenter({
                lat: coords.latitude,
                lng: coords.longitude,
            });
            googleMapRef.current?.setZoom(14);
        },
        () => {
            if (googleMapRef.current) {
                setError("Could not access your location. Check your browser permissions and try again.");
            }
        },
        { timeout: 10000 }
    );
}

return (
<section className="disaster-map" aria-labelledby="disaster-map-title">
    <h1 id="disaster-map-title">Disaster Map</h1>
    <p className="disaster-map-description">
    Explore the world map. Live disaster reports and supply requests are not connected yet.
    </p>
    {!apiKey && <p role="alert">Add VITE_GOOGLE_MAPS_API_KEY to .env.local and restart the development server.</p>}
    {error && <p role="alert">{error}</p>}
    {apiKey && <button type="button" onClick={useCurrentLocation}>Use my location</button>}
    {apiKey && <div ref={mapRef} className="disaster-map-frame" aria-label="Google world map" />}
    <p className="disaster-map-link">
    <a href="https://www.google.com/maps/@20,0,2z" target="_blank" rel="noopener noreferrer">
        Open a larger map
    </a>
    </p>
</section>
);
}
