import { useState } from 'react';
import { Col, Form, Row, Table } from 'react-bootstrap';

//the record of every supply sent between organizations: what was sent, where it went, and when.
//currentUid is used for the "only my organization" filter.
export default function TransferHistory({ transfers, loading, error, currentUid }) {
    const [search, setSearch] = useState('');
    const [onlyMine, setOnlyMine] = useState(false);

    const term = search.trim().toLowerCase();
    const shown = transfers.filter((transfer) => {
        if (onlyMine && transfer.fromUid !== currentUid && transfer.toUid !== currentUid) return false;
        if (!term) return true;
        return [transfer.supplyName, transfer.supplyType, transfer.fromOrganization, transfer.toOrganization, transfer.note]
            .some((value) => value?.toLowerCase().includes(term));
    });

    return (
        <section aria-labelledby="transferHistoryHeading" className="mt-5">
            <h2 id="transferHistoryHeading" className="h4">Transfer history</h2>
            <p className="text-muted">Every supply sent between organizations, newest first.</p>

            <Row className="g-2 mb-3 align-items-center">
                <Col xs={12} md={6}>
                    <Form.Control
                        type="search"
                        placeholder="Search by item or organization..."
                        aria-label="Search transfers"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />
                </Col>
                <Col xs={12} md={6}>
                    <Form.Check
                        type="switch"
                        id="transferOnlyMine"
                        label="Only transfers to or from me"
                        checked={onlyMine}
                        onChange={(event) => setOnlyMine(event.target.checked)}
                    />
                </Col>
            </Row>

            {loading && <p role="status" className="text-muted">Loading transfers...</p>}
            {error && <p role="alert" className="text-danger">{error}</p>}

            <Table responsive hover className="align-middle">
                <thead>
                    <tr>
                        <th>Sent</th>
                        <th>Item</th>
                        <th className="text-end">Quantity</th>
                        <th>From</th>
                        <th>To</th>
                        <th>Note</th>
                    </tr>
                </thead>
                <tbody>
                    {shown.map((transfer) => (
                        <tr key={transfer.id}>
                            <td>{transfer.sentAt ? transfer.sentAt.toLocaleString() : '—'}</td>
                            <td>
                                {transfer.supplyName}
                                {transfer.supplyType && <div className="small text-muted">{transfer.supplyType}</div>}
                            </td>
                            <td className="text-end">{transfer.quantity}</td>
                            <td>{transfer.fromOrganization}</td>
                            <td>{transfer.toOrganization}</td>
                            <td className="transfer_note">{transfer.note || '—'}</td>
                        </tr>
                    ))}
                    {!loading && shown.length === 0 && (
                        <tr>
                            <td colSpan={6} className="text-center text-muted py-4">
                                {transfers.length === 0 ? 'No transfers recorded yet.' : 'No matching transfers found.'}
                            </td>
                        </tr>
                    )}
                </tbody>
            </Table>
        </section>
    );
}
