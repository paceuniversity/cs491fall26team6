import './inventory.css'
import React, { useState } from 'react'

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
        }
    ]);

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