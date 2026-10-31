import './inventory.css';
import React, { useState, useEffect } from 'react';
import Button from 'react-bootstrap/Button';
import { useReactTable } from '@tanstack/react-table';

export default function Inventory() {
    //react table for main inventory
    const table = useReactTable(options);

}