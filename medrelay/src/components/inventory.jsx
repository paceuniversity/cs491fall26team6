import './inventory.css';
import { Container } from 'react-bootstrap';
import { useReactTable } from '@tanstack/react-table';

export default function Inventory() {
    //react table for main inventory
    //const table = useReactTable(options);
    <Container>
                <h1>MedRelay Inventory!</h1>

    </Container>
    
    const sampleInventory = [
    {
        id: 'item-001',
        itemName: 'Nitrile Gloves (Box of 100)',
        category: 'PPE',
        lotNumber: 'GLV-24817',
        quantity: 240,
        minQuantity: 50,
        expirationDate: '2028-03-15',
    },
    {
        id: 'item-002',
        itemName: 'Sterile Gauze Pads 4x4',
        category: 'Wound Care',
        lotNumber: 'GZE-10392',
        quantity: 35,
        minQuantity: 100,
        expirationDate: '2027-08-01',
    },
    {
        id: 'item-003',
        itemName: 'Oral Rehydration Salts',
        category: 'Medication',
        lotNumber: 'ORS-55120',
        quantity: 500,
        minQuantity: 200,
        expirationDate: '2026-11-20',
    },
    {
        id: 'item-004',
        itemName: 'Disposable Syringes 5mL',
        category: 'Injection Supplies',
        lotNumber: 'SYR-77064',
        quantity: 0,
        minQuantity: 150,
        expirationDate: '2029-01-10',
    },
    {
        id: 'item-005',
        itemName: 'Amoxicillin 500mg (Bottle)',
        category: 'Medication',
        lotNumber: 'AMX-31845',
        quantity: 80,
        minQuantity: 40,
        expirationDate: '2026-09-30',
    },
    ];

}