import { collection, getDocs, getFirestore } from "firebase/firestore";
import { useEffect, useState } from "react";
import { Button, Col, Container, Form, Row } from "react-bootstrap";
import image from "../assets/ngo.jpg";
import { app } from "../firebase/firebase";
import "./ngo.css";
import { filterSupplies } from "./supplyFilters.jsx";
const db = getFirestore(app);

function Ngo() {
    const [search, setSearch] = useState("");
    const [supplies, setSupplies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [type, setType] = useState("");
    const [minQuantity, setMinQuantity] = useState("");
    const [maxDistance, setMaxDistance] = useState("");
    const [origin, setOrigin] = useState(null);
    const [locating, setLocating] = useState(false);
    const [locationError, setLocationError] = useState("");
    const [showRequest, setShowRequest] = useState(false);
    useEffect(() => {
        let active = true;
        
        async function loadSupplies() {
            try {
                const snapshot = await getDocs(collection(db, "supplies"));
                if (active) {
                    setSupplies(snapshot.docs.map((doc) => ({
                        ...doc.data(),
                        id: doc.id,
                    })));
                }
            } catch (error) {
                console.error("Error fetching supplies:", error);
                if (active) setError("Unable to load supplies.");
            } finally {
                if (active) setLoading(false);
            }
        }

        loadSupplies();

        return () => {
            active = false;
        };
    }, []);

    const types = [...new Set(supplies.map((supply) => supply.type)
        .filter((value) => typeof value === "string" && value.trim()))].sort();
    const matches = filterSupplies(supplies, { search, type, minQuantity, maxDistance, origin });

    function useLocation() {
        setLocationError("");
        if (!navigator.geolocation) {
            setLocationError("Your browser does not support location. You can still filter by type and quantity.");
            return;
        }
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
                setOrigin({ latitude: coords.latitude, longitude: coords.longitude });
                setLocating(false);
            },
            (error) => {
                setLocationError(error.code === 1
                    ? "Location access was denied. Allow location access in your browser and try again."
                    : "Unable to get your location. Please try again.");
                setLocating(false);
            },
            { timeout: 10000, maximumAge: 60000 }
        );
    }

    function clearFilters() {
        setSearch("");
        setType("");
        setMinQuantity("");
        setMaxDistance("");
    }

    return (
        <Container className="ngo_container">
            <Row className="align-items-center">
                <Col xs={12} md={6}>
                    <img
                        src={image}
                        className="ngo_transportation"
                        alt="Medical supply transportation"
                    />
                </Col>

                <Col xs={12} md={6} className="text-start">
                    <h1 className="ngo_font">NGO supplies search portal</h1>
                    <h2 className="ngo_intro">
                        How can we help you to support medical supplies?
                    </h2>
                    <Button variant="primary" onClick={() => setShowRequest(true)}>
                        Request a supply
                    </Button>
                    {showRequest && (
        <div className="ngo_request_form">
            <Form.Label htmlFor="request-name">Supply needed</Form.Label>
            <Form.Control id="request-name" placeholder="Enter needed supply name" />

            <Form.Label htmlFor="request-urgency" className="mt-2">
                Urgency level
            </Form.Label>
            <Form.Select id="request-urgency" defaultValue="medium">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
            </Form.Select>
        </div>
)}
                    <Form.Control
                        type="search"
                        placeholder="Search medical supplies..."
                        aria-label="Search medical supplies"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />

                    <div className="ngo_filters">
                        <Row className="g-3">
                            <Col xs={12}>
                                <Form.Group controlId="supply-type">
                                    <Form.Label>Supply type</Form.Label>
                                    <Form.Select value={type} onChange={(event) => setType(event.target.value)}>
                                        <option value="">All types</option>
                                        {types.map((value) => <option key={value} value={value}>{value}</option>)}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col xs={12} sm={6}>
                                <Form.Group controlId="supply-quantity">
                                    <Form.Label>Minimum quantity</Form.Label>
                                    <Form.Control type="number" min="0" step="1" placeholder="Any quantity"
                                        value={minQuantity}
                                        onChange={(event) => {
                                            if (event.target.validity.valid) setMinQuantity(event.target.value);
                                        }} />
                                </Form.Group>
                            </Col>
                            <Col xs={12} sm={6}>
                                <Form.Group controlId="supply-distance">
                                    <Form.Label>Maximum distance</Form.Label>
                                    <Form.Select value={maxDistance} disabled={!origin} aria-describedby="distance-help"
                                        onChange={(event) => setMaxDistance(event.target.value)}>
                                        <option value="">Any distance</option>
                                        {[5, 10, 25, 50, 100].map((miles) => (
                                            <option key={miles} value={miles}>Within {miles} miles</option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>
                        <div className="ngo_filter_actions">
                            <Button variant="outline-primary" onClick={useLocation} disabled={locating}>
                                {locating ? "Getting location..." : origin ? "Update my location" : "Use my location"}
                            </Button>
                            <Button variant="outline-secondary" onClick={clearFilters}>Clear filters</Button>
                        </div>
                        <p id="distance-help" className="ngo_filter_hint">
                            {origin ? "Distances are straight-line miles from your location." : "Use your location to enable distance filtering."}
                            {" "}Supplies without a location are excluded when a distance limit is selected.
                        </p>
                        {locationError && <p role="alert" className="text-danger">{locationError}</p>}
                    </div>

                    <div className="input_results">
                        {loading && <p>Loading supplies...</p>}
                        {error && <p role="alert">{error}</p>}
                        {!loading && !error && <p role="status" className="ngo_result_count">{matches.length} available {matches.length === 1 ? "supply" : "supplies"} found</p>}
                        {!loading && !error && (
                            matches.length > 0 ? (
                                matches.map((supply) => (
                                    <div key={supply.id} className="supply_item">
                                        <p>Supply Name: {supply.name}</p>
                                        <p>Type: {supply.type}</p>
                                        <p>Quantity: {supply.count}</p>
                                        <p>Distance: {supply.distanceMiles === null
                                            ? origin ? "Location unavailable" : "Use your location to calculate"
                                            : `${supply.distanceMiles.toFixed(1)} miles`}</p>
                                    </div>
                                ))
                            ) : (
                                <p>No matching supplies found.</p>
                            )
                        )}
                    </div>
                </Col>
            </Row>
        </Container>
    );
}

export default Ngo;
