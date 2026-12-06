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
export default function TransferSupplyModal({ show, onHide, onTransfer, supply, currentUid }) {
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
        setForm(emptyForm);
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
                    <Modal.Title>Send {supply?.name || 'item'}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {error && <p role="alert" className="text-danger">{error}</p>}
                    <p className="text-muted">
                        {supply?.count ?? 0} in stock. Sending lowers the count and adds a record to the
                        transfer history.
                    </p>

                    <Form.Group className="mb-3" controlId="transferRecipient">
                        <Form.Label>Send to</Form.Label>
                        <Form.Select name="toUid" value={form.toUid} onChange={handleChange}
                            disabled={loadingProfiles} required>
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
                            value={form.quantity} onChange={handleChange} required />
                    </Form.Group>

                    <Form.Group controlId="transferNote">
                        <Form.Label>Note <span className="text-muted">(optional)</span></Form.Label>
                        <Form.Control name="note" maxLength={200} value={form.note} onChange={handleChange}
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
