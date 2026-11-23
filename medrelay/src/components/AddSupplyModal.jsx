import { useState } from 'react';
import { Button, Col, Form, Modal, Row } from 'react-bootstrap';

const emptyForm = {
    name: '',
    type: '',
    count: '',
    minCount: '',
    expirationDate: '',
    latitude: '',
    longitude: '',
};

//turn a saved supply into form values, so the form can be pre-filled for editing
function toForm(supply) {
    if (!supply) return emptyForm;
    return {
        name: supply.name ?? '',
        type: supply.type ?? '',
        count: String(supply.count ?? ''),
        minCount: String(supply.minCount ?? ''),
        expirationDate: supply.expirationDate ?? '',
        latitude: supply.location ? String(supply.location.latitude) : '',
        longitude: supply.location ? String(supply.location.longitude) : '',
    };
}

//used for both adding and editing. pass a supply to edit it; leave it out to add a new one.
export default function AddSupplyModal({ show, onHide, onSave, categories, supply = null }) {
    const isEditing = supply !== null;
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prevForm) => ({ ...prevForm, [name]: value }));
    };

    const handleClose = () => {
        setForm(emptyForm);
        setError('');
        onHide();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError('');
        try {
            await onSave({
                name: form.name,
                type: form.type,
                count: form.count,
                minCount: form.minCount,
                expirationDate: form.expirationDate,
                //location is optional
                location: form.latitude !== '' && form.longitude !== ''
                ? { latitude: form.latitude, longitude: form.longitude }
                : null,
            });
            handleClose();
        } catch (err) {
            console.error(isEditing ? 'Error updating supply:' : 'Error adding supply:', err);
            setError(isEditing
                ? 'Unable to save changes. Please try again.'
                : 'Unable to add item. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal show={show} onHide={handleClose} onShow={() => setForm(toForm(supply))} centered>
            <Form onSubmit={handleSubmit}>
                <Modal.Header closeButton>
                    <Modal.Title>{isEditing ? 'Edit item' : 'Add item'}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {error && <p role="alert" className="text-danger">{error}</p>}

                    <Form.Group className="mb-3" controlId="addSupplyName">
                        <Form.Label>Item name</Form.Label>
                        <Form.Control name="name" value={form.name} onChange={handleChange} required />
                    </Form.Group>

                    <Form.Group className="mb-3" controlId="addSupplyType">
                        <Form.Label>Type</Form.Label>
                        <Form.Control
                            name="type"
                            value={form.type}
                            onChange={handleChange}
                            list="addSupplyCategories"
                            placeholder="e.g. PPE"
                            required
                        />
                        <datalist id="addSupplyCategories">
                            {categories.map((type) => <option key={type} value={type} />)}
                        </datalist>
                    </Form.Group>

                   <Row className="mb-3">
                        <Form.Group as={Col} controlId="addSupplyCount">
                            <Form.Label>Count</Form.Label>
                            <Form.Control type="number" name="count" min="0" step="1"
                                value={form.count} onChange={handleChange} required />
                        </Form.Group>
                        <Form.Group as={Col} controlId="addSupplyMinCount">
                            <Form.Label>Minimum</Form.Label>
                            <Form.Control type="number" name="minCount" min="0" step="1"
                                value={form.minCount} onChange={handleChange} required />
                        </Form.Group>
                    </Row>

                    <Form.Group className="mb-3" controlId="addSupplyExpiration">
                        <Form.Label>Expiration date</Form.Label>
                        <Form.Control type="date" name="expirationDate"
                            value={form.expirationDate} onChange={handleChange} required />
                    </Form.Group>

                    <Row>
                        <Form.Group as={Col} controlId="addSupplyLatitude">
                            <Form.Label>Latitude <span className="text-muted">(optional)</span></Form.Label>
                            <Form.Control type="number" name="latitude" min="-90" max="90" step="any"
                                value={form.latitude} onChange={handleChange} />
                        </Form.Group>
                        <Form.Group as={Col} controlId="addSupplyLongitude">
                            <Form.Label>Longitude <span className="text-muted">(optional)</span></Form.Label>
                            <Form.Control type="number" name="longitude" min="-180" max="180" step="any"
                                value={form.longitude} onChange={handleChange} />
                        </Form.Group>
                    </Row>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={handleClose} disabled={saving}>Cancel</Button>
                    <Button type="submit" variant="primary" disabled={saving}>
                        {saving ? 'Saving...' : isEditing ? 'Save changes' : 'Add item'}
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
}