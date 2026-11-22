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

export default function AddSupplyModal ({ show, onHide, onAdd }) {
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
}