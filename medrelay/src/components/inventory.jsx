import {
    columnFilteringFeature,
    createColumnHelper,
    createFilteredRowModel,
    createPaginatedRowModel,
    createSortedRowModel,
    filterFn_equalsString,
    filterFn_includesString,
    globalFilteringFeature,
    rowPaginationFeature,
    rowSortingFeature,
    sortFn_alphanumeric,
    sortFn_basic,
    sortFn_text,
    tableFeatures,
    
} from '@tanstack/react-table';

import './inventory.css';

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

const features = tableFeatures({
    columnFilteringFeature,
    globalFilteringFeature,
    rowSortingFeature,
    rowPaginationFeature,
    filteredRowModel: createFilteredRowModel(),
    sortedRowModel: createSortedRowModel(),
    paginatedRowModel: createPaginatedRowModel(),
    filterFns: { includesString: filterFn_includesString, equalsString: filterFn_equalsString },
    sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic, text: sortFn_text },
});

const helper = createColumnHelper();

const columns = helper.columns([
    helper.accessor('itemName', {
        header: 'Item',
        sortFn: 'text',
    }),
    helper.accessor('category', {
        header: 'Category',
        sortFn: 'text',
        filterFn: 'equalsString',
    }),
    helper.accessor('lotNumber', {
        header: 'Lot Number',
        sortFn: 'alphanumeric',
    }),
    helper.accessor('quantity', {
        header: 'Quantity',
        sortFn: 'basic',
        enableGlobalFilter: false,
        meta: { className: 'text-end' },
    }),
    helper.accessor('minQuantity', {
        header: 'Minimum',
        sortFn: 'basic',
        enableGlobalFilter: false,
        meta: { className: 'text-end' },
    }),
    helper.accessor('expirationDate', {
        header: 'Expires',
        sortFn: 'basic',
        enableGlobalFilter: false,
        cell: ({ getValue }) => parseDate(getValue()).toLocaleDateString(),
    }),
    helper.accessor(getStatus, {
        id: 'status',
        header: 'Status',
        sortFn: (rowA, rowB, columnId) =>
            getStatusRank(rowA.getValue(columnId)) - getStatusRank(rowB.getValue(columnId)),
        filterFn: 'equalsString',
        enableGlobalFilter: false,
        cell: ({ getValue }) => <StatusBadge label={getValue()} />,
    }),
]);


