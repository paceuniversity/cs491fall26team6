import { useState } from 'react';
import { Button, Form, Modal } from 'react-bootstrap';
import { ACCOUNT_TYPE_LABELS, getAllUserProfiles } from '../firebase/profiles';
import { organizationName } from '../firebase/transfers';

const emptyForm = { toUid: '', quantity: '', note: '' };

//organizations that receive supplies are listed first in the recipient list
const RECIPIENT_ORDER = ['hospital', 'ngo', 'donor', 'volunteer'];

function recipientRank(profile) {
    const rank = RECIPIENT_ORDER.indexOf(profile.accountType);
    return rank === -1 ? RECIPIENT_ORDER.length : rank;
}

//records sending some (or all) of a supply to another organization.
//supply is the item being sent (or null when the modal is closed).
//onTransfer is called with { supply, quantity, from, to, note } and should throw if saving fails.
export default function TransferSupplyModal({ show, onHide, onTransfer, supply: providedSupply, currentUid, request, supplies = [] }) {
    const [selectedSupplyId, setSelectedSupplyId] = useState('');
    const supply = request ? supplies.find((item) => item.id === selectedSupplyId) : providedSupply;
    const [form, setForm] = useState(emptyForm);
    const [profiles, setProfiles] = useState([]);
    const [loadingProfiles, setLoadingProfiles] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const sender = profiles.find((profile) => profile.uid === currentUid);
    const recipients = profiles
        .filter((profile) => profile.uid !== currentUid)
        .sort((a, b) => recipientRank(a) - recipientRank(b)
            || organizationName(a).localeCompare(organizationName(b)));

    const loadProfiles = async () => {
        setForm(request ? { toUid: request.createdBy, quantity: String(request.quantity), note: `For supply request: ${request.name}`.slice(0, 200) } : emptyForm);
        const matching = supplies.filter((item) => item.count > 0 && item.name.trim().toLowerCase() === request?.name?.trim().toLowerCase());
        setSelectedSupplyId(matching.length === 1 ? matching[0].id : '');
        setError('');
        setLoadingProfiles(true);
        try {
            setProfiles(await getAllUserProfiles());
        } catch (err) {
            console.error('Error loading organizations:', err);
            setError('Unable to load organizations. Please try again.');
        } finally {
            setLoadingProfiles(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prevForm) => ({ ...prevForm, [name]: value }));
    };

    const handleClose = () => {
        if (saving) return;
        onHide();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (saving) return;
        const recipient = recipients.find((profile) => profile.uid === form.toUid);
        if (!recipient) {
            setError('Choose an organization to send to.');
            return;
        }
        setSaving(true);
        setError('');
        try {
            await onTransfer({
                supply,
                quantity: Number(form.quantity),
                from: { uid: currentUid, organization: organizationName(sender) },
                to: { uid: recipient.uid, organization: organizationName(recipient) },
                note: form.note,
            });
            setSaving(false);
            onHide();
        } catch (err) {
            console.error('Error recording transfer:', err);
            setError(err.message?.startsWith('Cannot') || err.message?.startsWith('Quantity')
                ? err.message
                : 'Unable to record transfer. Please try again.');
            setSaving(false);
        }
    };

    return (
        <Modal show={show} onHide={handleClose} onShow={loadProfiles} centered>
            <Form onSubmit={handleSubmit}>
                <Modal.Header closeButton={!saving}>
                    <Modal.Title>Send {request?.name || supply?.name || 'item'}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {error && <p role="alert" className="text-danger">{error}</p>}
                    <p className="text-muted">{request ? `Respond to the request for ${request.quantity} ${request.name}. Select the supplies you are sending to the requesting NGO.` : 'Record supplies sent to another organization.'} This adds a transfer record; the NGO confirms receipt separately.</p>
                    {request && <Form.Group className="mb-3" controlId="transferSupply">
                        <Form.Label>Supply to send</Form.Label>
                        <Form.Select value={selectedSupplyId} onChange={(event) => setSelectedSupplyId(event.target.value)} required disabled={saving}>
                            <option value="">Choose your supply</option>
                            {supplies.filter((item) => item.count > 0).map((item) => <option key={item.id} value={item.id}>{item.name} ({item.count} available)</option>)}
                        </Form.Select>
                        {!supplies.some((item) => item.count > 0) && <Form.Text>Add an available supply to your inventory before sending.</Form.Text>}
                    </Form.Group>}

                    <Form.Group className="mb-3" controlId="transferRecipient">
                        <Form.Label>Send to</Form.Label>
                        <Form.Select name="toUid" value={form.toUid} onChange={handleChange}
                            disabled={loadingProfiles || saving || Boolean(request)} required>
                            <option value="">
                                {loadingProfiles ? 'Loading organizations...' : 'Choose an organization'}
                            </option>
                            {recipients.map((profile) => (
                                <option key={profile.uid} value={profile.uid}>
                                    {organizationName(profile)}
                                    {ACCOUNT_TYPE_LABELS[profile.accountType]
                                        ? ` (${ACCOUNT_TYPE_LABELS[profile.accountType]})` : ''}
                                </option>
                            ))}
                        </Form.Select>
                    </Form.Group>

                    <Form.Group className="mb-3" controlId="transferQuantity">
                        <Form.Label>Quantity</Form.Label>
                        <Form.Control type="number" name="quantity" min="1" max={supply?.count ?? 0} step="1"
                            value={form.quantity} onChange={handleChange} disabled={saving} required />
                    </Form.Group>

                    <Form.Group controlId="transferNote">
                        <Form.Label>Note <span className="text-muted">(optional)</span></Form.Label>
                        <Form.Control name="note" disabled={saving} maxLength={200} value={form.note} onChange={handleChange}
                            placeholder="e.g. tracking number or delivery details" />
                    </Form.Group>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={handleClose} disabled={saving}>Cancel</Button>
                    <Button type="submit" variant="primary"
                        disabled={saving || loadingProfiles || !supply || supply.count === 0}>
                        {saving ? 'Sending...' : 'Record transfer'}
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
}
