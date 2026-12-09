import { collection, getDocs, getFirestore } from "firebase/firestore";
import { useEffect, useState } from "react";
import { Button, Col, Container, Form, Row } from "react-bootstrap";
import { useLocation } from "react-router-dom";
import image from "../assets/volunteer-community.jpg";
import { app } from "../firebase/firebase";
import AddShiftButton from "./AddShiftButton";
import "./ngo.css";
import LoadError from "./offline/LoadError";
import { useOnlineStatus } from "./offline/useOnlineStatus";
import RequestTransportModal from "./RequestTransportModal";
import { filterSupplies } from "./supplyFilters.jsx";
import { getSupplyRequestErrorMessage } from "./supplyRequestErrors";
import { createSupplyRequest, setSupplyRequestCompleted, undoSupplyRequest, updateSupplyRequest } from "./supplyRequestsStore";
import SupplyRequestsTable from "./SupplyRequestsTable";
import VerifiedOrganizationOnly from "./verification/VerifiedOrganizationOnly";
const db = getFirestore(app);

function NgoSection({ headingId, title, icon, action, className = "", children }) {
    return (
        <section className={`ngo_region ${className}`} aria-labelledby={headingId}>
            <header className="ngo_region_header">
                <span className="ngo_section_icon" aria-hidden="true">{icon}</span>
                <h2 id={headingId} tabIndex={-1}>{title}</h2>
                {action && <div className="ngo_region_action">{action}</div>}
            </header>
            {children}
        </section>
    );
}

function Ngo() {
    const routerLocation = useLocation();
    const disasterContext = routerLocation.state?.disaster ?? null;
    const [showDisasterContext, setShowDisasterContext] = useState(true);
    const [search, setSearch] = useState("");
    const [browseAll, setBrowseAll] = useState(false);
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
    const [requestName, setRequestName] = useState("");
    const [requestQuantity, setRequestQuantity] = useState("");
    const [requestUrgency, setRequestUrgency] = useState("medium");
    const [requestLocation, setRequestLocation] = useState("");
    const [requestEvent, setRequestEvent] = useState({ eventId: "", eventTitle: "" });
    const [submitting, setSubmitting] = useState(false);
    const [requestError, setRequestError] = useState("");
    const [requestSuccess, setRequestSuccess] = useState("");
    const [transportRequest, setTransportRequest] = useState(null);
    const [editingRequestId, setEditingRequestId] = useState(null);
    // Offline, a new request is saved on the device and sent later. Changing an existing
    // request needs a connection, so those buttons are turned off until it returns.
    const isOnline = useOnlineStatus();
    // Goes up by one each time "Try again" is pressed, which loads the supplies again.
    const [suppliesAttempt, setSuppliesAttempt] = useState(0);
    // True when the supplies on screen came from the copy saved on this device, not the server.
    const [suppliesFromSavedCopy, setSuppliesFromSavedCopy] = useState(false);

    function reloadSupplies() {
        setLoading(true);
        setError("");
        setSuppliesAttempt((current) => current + 1);
    }

    function openRequest(request = null) {
        setEditingRequestId(request?.id ?? null);
        setRequestName(request?.name ?? "");
        setRequestQuantity(request ? String(request.quantity) : "");
        setRequestUrgency(request?.urgency ?? "medium");
        const selected = !request && showDisasterContext ? disasterContext : null;
        const coordinates = selected && Number.isFinite(selected.latitude) && Number.isFinite(selected.longitude)
            ? `${selected.latitude.toFixed(4)}, ${selected.longitude.toFixed(4)}` : "";
        setRequestLocation(request?.location ?? (selected
            ? [selected.country || (selected.location !== "See map coordinates" && selected.location), coordinates].filter(Boolean).join(" · ").slice(0, 200)
            : ""));
        setRequestEvent({ eventId: request?.eventId ?? selected?.id ?? "", eventTitle: request?.eventTitle ?? selected?.title ?? "" });
        setRequestError("");
        setRequestSuccess("");
        setShowRequest(true);
    }

    async function undoRequest(request) {
        if (submitting || !window.confirm(`Remove your request for ${request.name}?`)) return;
        setSubmitting(true);
        setRequestError("");
        setRequestSuccess("");
        try {
            await undoSupplyRequest(request.id);
            if (editingRequestId === request.id) {
                setShowRequest(false);
                setEditingRequestId(null);
            }
            setRequestSuccess("Request removed.");
        } catch (error) {
            console.error("Unable to undo supply request:", error);
            setRequestError(getSupplyRequestErrorMessage(error, "undo"));
        } finally {
            setSubmitting(false);
        }
    }

    async function changeCompletion(request, completed) {
        if (submitting) return;
        setSubmitting(true);
        setRequestError("");
        setRequestSuccess("");
        try {
            await setSupplyRequestCompleted(request.id, completed);
            setRequestSuccess(completed
                ? "Supplies marked received. Donors can now see this request as completed."
                : "Completion undone. This request is pending again.");
        } catch (error) {
            console.error("Unable to update supply receipt:", error);
            setRequestError(getSupplyRequestErrorMessage(error, "update status"));
        } finally {
            setSubmitting(false);
        }
    }

    async function submitRequest(event) {
        event.preventDefault();
        if (submitting) return;
        setRequestError("");
        setRequestSuccess("");
        const quantity = Number(requestQuantity);
        if (!requestName.trim() || !Number.isSafeInteger(quantity) || quantity < 1) {
            setRequestError("Enter a supply name and a positive whole quantity.");
            return;
        }
        if (editingRequestId && !isOnline) {
            setRequestError("You are offline. Reconnect to save changes to a request.");
            return;
        }
        setSubmitting(true);
        try {
            const values = { name: requestName, quantity, urgency: requestUrgency, location: requestLocation, ...requestEvent };
            let waitingToSend = false;
            if (editingRequestId) await updateSupplyRequest(editingRequestId, values);
            else {
                const created = await createSupplyRequest(values);
                waitingToSend = created.waitingToSend;
                // Transport details need the request on the server, so they wait until it is sent.
                if (!waitingToSend) setTransportRequest({ id: created.id, ...values, name: requestName.trim() });
            }
            setRequestName("");
            setRequestQuantity("");
            setRequestUrgency("medium");
            setShowRequest(false);
            setRequestSuccess(editingRequestId
                ? "Request updated."
                : waitingToSend
                    ? "Request saved on this device. It will be sent when you are back online."
                    : "Request submitted. A Transportation shift is now available for volunteers.");
            setEditingRequestId(null);
        } catch (error) {
            console.error("Unable to write to Firestore collection request:", error);
            setRequestError(getSupplyRequestErrorMessage(error, editingRequestId ? "edit" : "submit"));
        } finally {
            setSubmitting(false);
        }
    }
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
                    setSuppliesFromSavedCopy(snapshot.metadata.fromCache);
                    setError("");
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
    // Also runs when the connection comes back, so supplies that could not load offline appear by themselves.
    }, [suppliesAttempt, isOnline]);

    // An empty list from the saved copy means the supplies were never loaded on this device.
    const notSavedOffline = !loading && !error && supplies.length === 0 && suppliesFromSavedCopy;
    const types =[...new Set(supplies.map((supply) => supply.type)
        .filter((value) => typeof value === "string" && value.trim()))].sort();
    const matches = filterSupplies(supplies, { search, type, minQuantity, maxDistance, origin });
    const hasFilters = Boolean(search.trim() || type || minQuantity || maxDistance);
    const showResults = hasFilters || browseAll;

    function useMyLocation() {
        setLocationError("");
        if (!navigator.geolocation) {
            setLocationError("Location is unavailable in this browser.");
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
                    ? "Allow location access in your browser to search nearby."
                    : "Unable to get your location. Please try again.");
                setLocating(false);
            },
            { timeout: 10000, maximumAge: 60000 }
        );
    }

    function clearFilters() {
        setBrowseAll(false);
        setSearch("");
        setType("");
        setMinQuantity("");
        setMaxDistance("");
    }

    return (
        <Container className="ngo_container" style={{ "--ngo-image": `url(${image})` }}>
            {transportRequest && <RequestTransportModal key={transportRequest.id} request={transportRequest}
                onHide={() => setTransportRequest(null)} onSaved={() => {
                    setTransportRequest(null);
                    setRequestSuccess("Transport details saved. Volunteers will see the schedule when you set a shift time.");
                }} />}
            <Row className="align-items-center">
                <Col xs={12} className="text-start ngo_content">
                    <header className="ngo_dashboard_header">
                        <div className="ngo_header_copy">
                            <span className="ngo_workspace_label">NGO workspace</span>
                            <h1 className="ngo_font">Supplies & requests</h1>
                            <p className="ngo_hero_description">Get essential supplies to the people who need them. Coordinate requests, connect with volunteers, and keep your response moving.</p>
                            <div className="ngo_overview" aria-label="Inventory overview">
                                <div><strong>{loading || error ? "—" : supplies.length}</strong><span>Supply listings</span></div>
                                <div><strong>{loading || error ? "—" : types.length}</strong><span>Supply types</span></div>
                                <a href="#ngo-search-heading">Find supplies <span aria-hidden="true">↗</span></a>
                            </div>
                        </div>
                        <figure className="ngo_hero_photo">
                            <img src={image} alt="Volunteers packing medicine, water, and other aid supplies into boxes" width="1600" height="1067" fetchPriority="high" />
                            <figcaption>
                                <span>People helping people</span>
                                <strong>Small actions. Essential support.</strong>
                                <p>Bring supplies and community together.</p>
                            </figcaption>
                        </figure>
                    </header>
    
                    <nav className="ngo_section_navigation" aria-label="NGO workspace sections">
                        <a href="#ngo-request-heading"><span className="ngo_action_number">01 / REQUEST</span><strong>Share what you need <span aria-hidden="true">↗</span></strong><span>Post a request and track receipt.</span></a>
                        <a href="#ngo-volunteers-heading"><span className="ngo_action_number">02 / COORDINATE</span><strong>Bring your team together <span aria-hidden="true">↗</span></strong><span>Create shifts for local volunteers.</span></a>
                        <a href="#ngo-search-heading"><span className="ngo_action_number">03 / DISCOVER</span><strong>Find essential supplies <span aria-hidden="true">↗</span></strong><span>Explore inventory and nearby listings.</span></a>
                    </nav>

            {disasterContext && showDisasterContext && (
                <section className="ngo_disaster_context" aria-label="Selected event from map">
                    <div className="ngo_selected_location">
                        <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg>
                        <div>
                            <span className="ngo_selected_location_label">Selected location from map</span>
                            <h2>{disasterContext.title || "Selected event"}</h2>
                            <p>
                                {disasterContext.country || (disasterContext.location !== "See map coordinates" && disasterContext.location) || "Event coordinates"}
                                {Number.isFinite(disasterContext.latitude) && Number.isFinite(disasterContext.longitude)
                                    ? ` · ${disasterContext.latitude.toFixed(4)}, ${disasterContext.longitude.toFixed(4)}`
                                    : " · Coordinates unavailable"}
                            </p>
                        </div>
                    </div>
                    <details>
                    <summary>View event details</summary>
                    <div className="ngo_disaster_context_body">
                    <dl className="ngo_disaster_context_details">
                        <div><dt>Place</dt><dd>{disasterContext.location || disasterContext.country || "See coordinates"}</dd></div>
                        {disasterContext.source && <div><dt>Source</dt><dd>{disasterContext.source}</dd></div>}
                        <div><dt>Event type</dt><dd>{disasterContext.disasterType || "Not provided"}</dd></div>
                        <div><dt>Status</dt><dd>{disasterContext.statusLabel || "Unknown"}</dd></div>
                        <div><dt>Latest source timestamp</dt><dd>{disasterContext.updatedAt?.slice(0, 10) || "Not provided"}</dd></div>
                        <div><dt>Closed date</dt><dd>{disasterContext.endDate?.slice(0, 10) || "Not provided"}</dd></div>
                        <div><dt>Date</dt><dd>{disasterContext.eventDate?.slice(0, 10) || "Unknown"}</dd></div>
                        <div><dt>Location</dt><dd>
                            {typeof disasterContext.latitude === "number" && typeof disasterContext.longitude === "number"
                                ? `${disasterContext.latitude.toFixed(4)}, ${disasterContext.longitude.toFixed(4)}`
                                : "Unknown"}
                        </dd></div>
                    </dl>
                    {disasterContext.description && <p className="mt-3">{disasterContext.description}</p>}
                    <p className="mt-3">Medical-supply and volunteer needs are unverified. Confirm needs with local responders before posting.</p>
                    <div className="d-flex flex-wrap align-items-center gap-3">
                        {disasterContext.sourceUrl?.startsWith("https://eonet.gsfc.nasa.gov/") && (
                            <a href={disasterContext.sourceUrl} target="_blank" rel="noopener noreferrer">View NASA event record</a>
                        )}
                    </div>
                    </div>
                    </details>
                    <Button variant="link" size="sm" onClick={() => setShowDisasterContext(false)}>Clear selected event</Button>
                </section>
            )}

                    <NgoSection headingId="ngo-volunteers-heading" title="Volunteer shifts"
                        className="ngo_volunteer_region"
                        icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="7" r="3" /><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6M21 21v-3a6 6 0 0 0-4-5.65" /></svg>}
                        action={<div className="d-flex flex-wrap gap-2">
                            {disasterContext && showDisasterContext && <AddShiftButton disaster={disasterContext} label="Post for selected event" />}
                            <AddShiftButton variant={disasterContext && showDisasterContext ? "outline-primary" : "primary"} label={disasterContext && showDisasterContext ? "Create a shift manually" : "Post volunteer shift"} />
                        </div>}>
                        <p className="mb-0">Recruit volunteers by posting tasks, a meeting location, and a schedule.</p>
                        {disasterContext && showDisasterContext && <p className="mt-3 mb-0">Event reference: <strong>{disasterContext.title}</strong></p>}
                    </NgoSection>

                    <NgoSection headingId="ngo-request-heading" title="Supply requests"
                        icon="＋" className="ngo_request_region" action={
                        <VerifiedOrganizationOnly>
                            <Button variant="primary" disabled={submitting} onClick={() => openRequest()}>
                                Request supplies
                            </Button>
                        </VerifiedOrganizationOnly>}>
                        <p>Request medical supplies and track their receipt.</p>
                        <ol className="ngo_request_steps" aria-label="How supply requests work">
                            <li><span aria-hidden="true">1</span><div><strong>Describe your need</strong><p>Add supplies, quantity, and urgency.</p></div></li>
                            <li><span aria-hidden="true">2</span><div><strong>Arrange transport</strong><p>Share pickup and delivery details.</p></div></li>
                            <li><span aria-hidden="true">3</span><div><strong>Confirm receipt</strong><p>Mark your request received.</p></div></li>
                        </ol>
                        {disasterContext && showDisasterContext && <p>Event reference: <strong>{disasterContext.title}</strong></p>}
                        {requestSuccess && <p role="status" className="text-success">{requestSuccess}</p>}
                        {requestError && <p role="alert" className="text-danger">{requestError}</p>}
                        {showRequest && (
                            <Form onSubmit={submitRequest} className="p-3 mb-3 bg-white border rounded">
                                <h3 className="h5">{editingRequestId ? "Edit supply request" : "New supply request"}</h3>
                                {requestEvent.eventTitle && <p>Requesting supplies for <strong>{requestEvent.eventTitle}</strong>.</p>}
                                <p className="text-muted small">This request will appear in Supplies needed and create a volunteer transportation shift. You can arrange delivery details after submitting.</p>
                                <fieldset disabled={submitting}>
                                    <Form.Group controlId="request-location" className="mb-3">
                                        <Form.Label>Location needing supplies</Form.Label>
                                        <Form.Control required maxLength={200} placeholder="Affected area, clinic, or delivery address"
                                            value={requestLocation} onChange={(event) => setRequestLocation(event.target.value)} />
                                        <Form.Text>Review the selected coordinates or enter a more specific location. The volunteer shift will reference this area.</Form.Text>
                                    </Form.Group>
                                    <Form.Group controlId="request-name" className="mb-3">
                                        <Form.Label>Supply needed</Form.Label>
                                        <Form.Control required maxLength={120} placeholder="e.g. Medical gloves"
                                            value={requestName} onChange={(event) => setRequestName(event.target.value)} />
                                    </Form.Group>
                                    <Form.Group controlId="request-quantity" className="mb-3">
                                        <Form.Label>Quantity</Form.Label>
                                        <Form.Control required type="number" min="1" step="1" max={Number.MAX_SAFE_INTEGER}
                                            value={requestQuantity} onChange={(event) => setRequestQuantity(event.target.value)} />
                                    </Form.Group>
                                    <Form.Group controlId="request-urgency" className="mb-3">
                                        <Form.Label>Urgency</Form.Label>
                                        <Form.Select value={requestUrgency} onChange={(event) => setRequestUrgency(event.target.value)}>
                                            <option value="high">High</option>
                                            <option value="medium">Medium</option>
                                            <option value="low">Low</option>
                                        </Form.Select>
                                    </Form.Group>
                                    <div className="d-flex flex-wrap gap-2">
                                        <Button type="submit">{submitting ? "Saving..." : editingRequestId ? "Save changes" : "Submit request"}</Button>
                                        <Button type="button" variant="outline-secondary" onClick={() => { setShowRequest(false); setRequestError(""); }}>Cancel</Button>
                                    </div>
                                </fieldset>
                            </Form>
                        )}
                        <SupplyRequestsTable title="Supply requests" onEdit={openRequest} onUndo={undoRequest}
                            onCompletionChange={changeCompletion} onTransport={setTransportRequest} busy={submitting || !isOnline} />
                    </NgoSection>

                    <NgoSection headingId="ngo-search-heading" title="Available supplies"
                        className="ngo_search_region" icon={
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="6" /><path d="m15 15 5 5" /></svg>
                        }>
                        <Form.Control
                            type="search"
                            placeholder="Search medical supplies..."
                            aria-label="Search medical supplies"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />

                        {types.length > 0 && <div className="ngo_type_chips" role="group" aria-label="Filter by supply type">
                            <button type="button" aria-pressed={!type} onClick={() => { setType(""); setBrowseAll(true); }}>All types</button>
                            {types.map((value) => <button key={value} type="button" aria-pressed={type === value}
                                onClick={() => { setType(value); setBrowseAll(true); }}>{value}</button>)}
                        </div>}
                        <details className="ngo_filters ngo_filter_disclosure">
                            <summary>Filters <span>{type || minQuantity || maxDistance ? "Applied" : "Type, quantity & distance"}</span></summary>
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
                                <Button variant="outline-primary" onClick={useMyLocation} disabled={locating}>
                                    {locating ? "Getting location..." : origin ? "Update my location" : "Use my location"}
                                </Button>
                                <Button variant="outline-secondary" onClick={clearFilters}>Clear filters</Button>
                            </div>
                            <p id="distance-help" className="ngo_filter_hint">
                                {origin ? "Distances shown in straight-line miles." : "Use your location to filter by distance."}
                                {maxDistance && " Listings without a location are hidden."}
                            </p>
                            {locationError && <p role="alert" className="text-danger">{locationError}</p>}
                        </details>

                        {!hasFilters && <div className="mt-3">
                            <Button variant="outline-primary" size="sm"
                                aria-expanded={showResults} aria-controls="ngo-supply-results"
                                onClick={() => setBrowseAll((open) => !open)}>
                                {browseAll ? "Hide supplies" : "Browse all supplies"}
                            </Button>
                        </div>}
                        {!showResults && <div className="ngo_search_empty">
                            <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="M3 8v9l9 5 9-5V8M12 13v9" /></svg>
                            <p>What supplies do you need?</p>
                            <span>Search above or browse the inventory.</span>
                        </div>}
                        <div id="ngo-supply-results" className="input_results" hidden={!showResults}>
                            {loading && <p>Loading supplies...</p>}
                            {error && <LoadError message={error} onRetry={reloadSupplies} />}
                            {notSavedOffline && (
                                <LoadError message="The supplies have not been saved on this device yet." onRetry={reloadSupplies} />
                            )}
                            {!loading && !error && !notSavedOffline && <p role="status" className="ngo_result_count">{matches.length} {matches.length === 1 ? "item" : "items"} found</p>}
                            {showResults && !loading && !error && !notSavedOffline && (
                                matches.length > 0 ? (
                                    matches.map((supply) => (
                                        <details key={supply.id} className="supply_item">
                                            <summary>{supply.name}</summary>
                                            <p>Type: {supply.type}</p>
                                            <p>Quantity: {supply.count}</p>
                                            <p>Distance: {supply.distanceMiles === null
                                                ? origin ? "Location unavailable" : "Location needed"
                                                : `${supply.distanceMiles.toFixed(1)} miles`}</p>
                                        </details>
                                    ))
                                ) : (
                                    <p>No matching supplies found.</p>
                                )
                            )}
                        </div>
                    </NgoSection>
                </Col>
            </Row>
        </Container>
    );
}

export default Ngo;
