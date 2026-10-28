import './inventory.css';
import React, { useState, useEffect } from 'react';
import Button from 'react-bootstrap/Button';

export default function Inventory() {
    //define the inventory array in react state
    const [inventory, setInventory] = useState([
        {
            id: "SKU-01",
            name: "Vial 10ml",
            category: "Medical",
            quantity: 10,
            reorderThreshold: 5,
            expirationDate: "2026-12-31",
            location: "Warehouse A"
        },
        {
            id: "SKU-02",
            name: "Syringe 10ml",
            category: "Medical",
            quantity: 3,
            reorderThreshold: 20,
            expirationDate: "2026-12-31",
            location: "Warehouse B"
        }
    ]);

    //state for new item
    const [isAdding, setIsAdding] = useState(false);
    const [newItem, setNewItem] = useState({
        id: "",
        name: "",
        category: "",
        quantity: 0,
        reorderThreshold: 0,
        expirationDate: "",
        location: ""
    }); 

    //function to add a new item
    const addItem = (newItem) => {
        setInventory([...inventory, newItem]);
    };

    //function to update stock quantity
    const updateQuantity = (id, newQuantity) => {
        const updatedInventory = inventory.map(item => item.id === id ? { ...item, quantity: newQuantity } : item);
        setInventory(updatedInventory);
    };

    //button to add a new item
    const addButton = (
        <Button onClick={() => setIsAdding(true)}>
            Add Item
        </Button>
    );

    //button to remove an item
    const removeButton = (id) => (
        <Button onClick={() => setInventory(inventory.filter(item => item.id !== id))}>
            Remove
        </Button>
    );

    
    // return (
    //     <div className="inventory">
    //         <h1>Inventory</h1>
    //         <ul>
    //             {inventory.map((item, index) => (
    //                 <li key={index}>{item.name} - {item.quantity}</li>
    //             ))}
    //         </ul>
    //     </div>
    // );