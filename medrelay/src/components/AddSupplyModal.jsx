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

export default function AddSupplyModal({ show, onHide, onSave, categories }) {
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
            console.error('Error adding supply:', err);
            setError('Unable to add item. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal show={show} onHide={handleClose} centered>
            <Form onSubmit={handleSubmit}>
                <Modal.Header closeButton>
                    <Modal.Title>Add item</Modal.Title>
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
                        {saving ? 'Saving...' : 'Add item'}
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
}