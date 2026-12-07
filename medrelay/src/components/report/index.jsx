import { useEffect, useState } from 'react';
import { Badge, Button, Card, Col, Container, Form, Row, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/authContext/useAuth';
import { getAllUserProfiles } from '../../firebase/profiles';
import { getAllSupplies } from '../../firebase/supplies';
import { getAllTransfers, organizationName } from '../../firebase/transfers';
import { getStatus, getStatusRank, parseDate, STATUSES } from '../supplyStatus';
import './report.css';

const pad = (n) => String(n).padStart(2, '0');
const toInputDate = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

function defaultRange() {
    const today = new Date();
    const monthAgo = new Date(today);
    monthAgo.setDate(today.getDate() - 30);
    return { from: toInputDate(monthAgo), to: toInputDate(today) };
}

//true when date falls on or between the from and to days (both included)
function inPeriod(date, from, to) {
    if (!date) return false;
    const end = parseDate(to);
    end.setDate(end.getDate() + 1);
    return date >= parseDate(from) && date < end;
}

const NEEDS_ATTENTION = ['Expired', 'Out of Stock', 'Expiring Soon', 'Low Stock'];

//a printable record of donations received, transfers between organizations and current inventory
//over a chosen period. "Print / Save as PDF" opens the browser's print dialog, where the report
//can be printed or saved as a PDF file.
export default function DonationReport() {
    const { currentUser } = useAuth();
    const uid = currentUser?.uid;
    const [range, setRange] = useState(defaultRange);
    const [onlyMine, setOnlyMine] = useState(false);
    const [data, setData] = useState({ supplies: [], transfers: [], profiles: [] });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        Promise.all([getAllSupplies(), getAllTransfers(), getAllUserProfiles()])
            .then(([supplies, transfers, profiles]) => {
                if (active) setData({ supplies, transfers, profiles });
            })
            .catch((err) => {
                console.error('Error loading report data:', err);
                if (active) setError('Unable to load report data. Please try again.');
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    const validRange = range.from && range.to && range.from <= range.to;
    const { from, to } = range;

    const profileById = new Map(data.profiles.map((profile) => [profile.uid, profile]));
    const donorName = (createdBy) => (createdBy ? organizationName(profileById.get(createdBy)) : 'Added by an administrator');

    //units sent away from each supply, so a donation's original size can be shown
    const unitsSent = new Map();
    data.transfers.forEach((transfer) => {
        unitsSent.set(transfer.supplyId, (unitsSent.get(transfer.supplyId) ?? 0) + transfer.quantity);
    });

    const inventory = data.supplies.filter((supply) => !onlyMine || supply.createdBy === uid);
    const donations = validRange
        ? inventory
            .filter((supply) => inPeriod(supply.createdAt, from, to))
            .sort((a, b) => a.createdAt - b.createdAt)
        : [];
    const transfers = validRange
        ? data.transfers
            .filter((transfer) => !onlyMine || transfer.fromUid === uid || transfer.toUid === uid)
            .filter((transfer) => inPeriod(transfer.sentAt, from, to))
            .sort((a, b) => a.sentAt - b.sentAt)
        : [];
    const inventoryByStatus = [...inventory].sort((a, b) =>
        getStatusRank(getStatus(a)) - getStatusRank(getStatus(b)) || a.name.localeCompare(b.name));

    const donatedUnits = (supply) => supply.count + (unitsSent.get(supply.id) ?? 0);
    const sum = (list, value) => list.reduce((total, item) => total + value(item), 0);

    const summary = [
        { title: 'Donations received', value: donations.length, detail: `${sum(donations, donatedUnits)} units` },
        { title: 'Transfers sent', value: transfers.length, detail: `${sum(transfers, (t) => t.quantity)} units` },
        { title: 'Items in inventory', value: inventory.length, detail: `${sum(inventory, (s) => s.count)} units in stock` },
        {
            title: 'Items needing attention',
            value: inventory.filter((supply) => NEEDS_ATTENTION.includes(getStatus(supply))).length,
            detail: 'expired, expiring or low',
        },
    ];

    const formatDate = (dateString) => parseDate(dateString).toLocaleDateString();

    return (
        <Container className="report_page">
            <div className="report_controls d-print-none">
                <Link to="/inventory">&larr; Back to inventory</Link>
                <h1 className="report_title mt-2">Donation report</h1>
                <p className="text-muted">
                    Choose a period, then print the report or save it as a PDF from the print dialog.
                </p>
                <Row className="g-3 align-items-end mb-4">
                    <Form.Group as={Col} xs={6} md={3} controlId="reportFrom">
                        <Form.Label>From</Form.Label>
                        <Form.Control type="date" value={from} max={to || undefined}
                            onChange={(event) => setRange((r) => ({ ...r, from: event.target.value }))} />
                    </Form.Group>
                    <Form.Group as={Col} xs={6} md={3} controlId="reportTo">
                        <Form.Label>To</Form.Label>
                        <Form.Control type="date" value={to} min={from || undefined}
                            onChange={(event) => setRange((r) => ({ ...r, to: event.target.value }))} />
                    </Form.Group>
                    <Col xs={12} md={3}>
                        <Form.Check type="switch" id="reportOnlyMine" label="Only my organization"
                            checked={onlyMine} onChange={(event) => setOnlyMine(event.target.checked)} />
                    </Col>
                    <Col xs={12} md={3} className="text-md-end">
                        <Button onClick={() => window.print()} disabled={loading || !!error || !validRange}>
                            Print / Save as PDF
                        </Button>
                    </Col>
                </Row>
                {!validRange && <p role="alert" className="text-danger">Choose a start date on or before the end date.</p>}
            </div>

            {loading && <p role="status" className="text-muted">Loading report...</p>}
            {error && <p role="alert" className="text-danger">{error}</p>}

            {!loading && !error && validRange && (
                <article className="report_document">
                    <header className="report_header">
                        <h2 className="h3 mb-1">MedRelay donation report</h2>
                        <div>
                            Period: <strong>{formatDate(from)}</strong> to <strong>{formatDate(to)}</strong>
                            {' · '}{onlyMine ? organizationName(profileById.get(uid)) : 'All organizations'}
                        </div>
                        <div className="text-muted small">Generated {new Date().toLocaleString()}</div>
                    </header>

                    <Row xs={2} lg={4} className="g-3 my-3 report_summary">
                        {summary.map((card) => (
                            <Col key={card.title}>
                                <Card className="h-100">
                                    <Card.Body>
                                        <div className="report_count">{card.value}</div>
                                        <div>{card.title}</div>
                                        <div className="small text-muted">{card.detail}</div>
                                    </Card.Body>
                                </Card>
                            </Col>
                        ))}
                    </Row>

                    <section className="report_section">
                        <h3 className="h5">Donations received</h3>
                        <p className="small text-muted">
                            Items added to the inventory during the period. Units are what is in stock now plus
                            what has since been sent to other organizations.
                        </p>
                        <Table size="sm" bordered>
                            <thead>
                                <tr>
                                    <th>Date</th><th>Item</th><th>Type</th><th>Donated by</th>
                                    <th className="text-end">Units</th><th>Expires</th>
                                </tr>
                            </thead>
                            <tbody>
                                {donations.map((supply) => (
                                    <tr key={supply.id}>
                                        <td>{supply.createdAt.toLocaleDateString()}</td>
                                        <td>{supply.name}</td>
                                        <td>{supply.type}</td>
                                        <td>{donorName(supply.createdBy)}</td>
                                        <td className="text-end">{donatedUnits(supply)}</td>
                                        <td>{supply.expirationDate ? formatDate(supply.expirationDate) : '—'}</td>
                                    </tr>
                                ))}
                                {donations.length === 0 && (
                                    <tr><td colSpan={6} className="text-center text-muted">No donations in this period.</td></tr>
                                )}
                            </tbody>
                        </Table>
                    </section>

                    <section className="report_section">
                        <h3 className="h5">Supply transfers</h3>
                        <p className="small text-muted">Supplies sent between organizations during the period.</p>
                        <Table size="sm" bordered>
                            <thead>
                                <tr>
                                    <th>Sent</th><th>Item</th><th className="text-end">Quantity</th>
                                    <th>From</th><th>To</th><th>Note</th>
                                </tr>
                            </thead>
                            <tbody>
                                {transfers.map((transfer) => (
                                    <tr key={transfer.id}>
                                        <td>{transfer.sentAt.toLocaleString()}</td>
                                        <td>{transfer.supplyName}</td>
                                        <td className="text-end">{transfer.quantity}</td>
                                        <td>{transfer.fromOrganization}</td>
                                        <td>{transfer.toOrganization}</td>
                                        <td>{transfer.note || '—'}</td>
                                    </tr>
                                ))}
                                {transfers.length === 0 && (
                                    <tr><td colSpan={6} className="text-center text-muted">No transfers in this period.</td></tr>
                                )}
                            </tbody>
                        </Table>
                    </section>

                    <section className="report_section">
                        <h3 className="h5">Current inventory</h3>
                        <p className="small text-muted">Every item in stock when the report was generated, most urgent first.</p>
                        <Table size="sm" bordered>
                            <thead>
                                <tr>
                                    <th>Item</th><th>Type</th><th>Donated by</th><th className="text-end">Count</th>
                                    <th className="text-end">Minimum</th><th>Expires</th><th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {inventoryByStatus.map((supply) => {
                                    const status = STATUSES[getStatusRank(getStatus(supply))];
                                    return (
                                        <tr key={supply.id}>
                                            <td>{supply.name}</td>
                                            <td>{supply.type}</td>
                                            <td>{donorName(supply.createdBy)}</td>
                                            <td className="text-end">{supply.count}</td>
                                            <td className="text-end">{supply.minCount}</td>
                                            <td>{supply.expirationDate ? formatDate(supply.expirationDate) : '—'}</td>
                                            <td><Badge bg={status.bg} text={status.text}>{status.label}</Badge></td>
                                        </tr>
                                    );
                                })}
                                {inventoryByStatus.length === 0 && (
                                    <tr><td colSpan={7} className="text-center text-muted">No items in inventory.</td></tr>
                                )}
                            </tbody>
                        </Table>
                    </section>
                </article>
            )}
        </Container>
    );
}
