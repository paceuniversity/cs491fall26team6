import { collection, getDocs, getFirestore } from "firebase/firestore";
import { useEffect, useState } from "react";
import { Col, Container, Form, Row } from "react-bootstrap";
import image from "../assets/ngo.jpg";
import { app } from "../firebase/firebase";
import "./ngo.css";
const db = getFirestore(app);

function Ngo() {
    const [search, setSearch] = useState("");
    const [supplies, setSupplies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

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

    const searchTerm = search.trim().toLowerCase();
    const matches = supplies.filter(
        (supply) =>
            typeof supply.name === "string" &&
            supply.name.toLowerCase().includes(searchTerm)
    );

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
                    <Form.Control
                        type="search"
                        placeholder="Search medical supplies..."
                        aria-label="Search medical supplies"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />

                    <div className="input_results">
                        {loading && <p>Loading supplies...</p>}
                        {error && <p role="alert">{error}</p>}
                        {!loading && !error && searchTerm && (
                            matches.length > 0 ? (
                                matches.map((supply) => (
                                    <div key={supply.id} className="border rounded p-3 mb-2">
                                        <h3 className="fs-5">{supply.name}</h3>
                                        <p>Type: {supply.type}</p>
                                        <p className="mb-0">Quantity: {supply.quantity}</p>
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
