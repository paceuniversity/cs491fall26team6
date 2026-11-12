import "./DisasterMap.css";

export default function DisasterMap() {
  return (
    <section className="disaster-map" aria-labelledby="disaster-map-title">
      <h1 id="disaster-map-title">Disaster Map</h1>
      <p className="disaster-map-description">
        Explore the world map. Live disaster reports and supply requests are not connected yet.
      </p>
      <iframe
        className="disaster-map-frame"
        title="Interactive world map from OpenStreetMap"
        src="https://www.openstreetmap.org/export/embed.html?bbox=-180%2C-70%2C180%2C80&layer=mapnik"
        loading="lazy"
      />
      <p className="disaster-map-link">
        <a href="https://www.openstreetmap.org/#map=2/20/0" target="_blank" rel="noopener noreferrer">
          Open a larger map
        </a>
      </p>
    </section>
  );
}
