import { useState } from 'react';
import { Button, Modal } from 'react-bootstrap';

//asks the user to confirm before an item is permanently removed from inventory.
//supply is the item to remove (or null when the modal is closed).
//onRemove is called with the supply and should throw if the removal fails.
export default function RemoveSupplyModal({ show, onHide, onRemove, supply }) {
    const [removing, setRemoving] = useState(false);
    const [error, setError] = useState('');

    const handleClose = () => {
        //don't let the modal close in the middle of a removal
        if (removing) return;
        setError('');
        onHide();
    };

    const handleRemove = async () => {
        setRemoving(true);
        setError('');
        try {
            await onRemove(supply);
            setRemoving(false);
            onHide();
        } catch (err) {
            console.error('Error removing supply:', err);
            setError('Unable to remove item. Please try again.');
            setRemoving(false);
        }
    };

    return (
        <Modal show={show} onHide={handleClose} centered>
            <Modal.Header closeButton={!removing}>
                <Modal.Title>Remove item</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {error && <p role="alert" className="text-danger">{error}</p>}
                <p className="mb-0">
                    Are you sure you want to remove <strong>{supply?.name || 'this item'}</strong> from
                    the inventory? This cannot be undone.
                </p>
            </Modal.Body>
            <Modal.Footer>
                <Button variant="secondary" onClick={handleClose} disabled={removing}>Cancel</Button>
                <Button variant="danger" onClick={handleRemove} disabled={removing || !supply}>
                    {removing ? 'Removing...' : 'Remove item'}
                </Button>
            </Modal.Footer>
        </Modal>
    );
}
