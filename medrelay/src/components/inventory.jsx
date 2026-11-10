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
    useTable,
} from '@tanstack/react-table';
import './inventory.css';
import { useState } from 'react';
import { Badge, Card, Col, Container, Form, Pagination, Row, Table } from 'react-bootstrap';

const sampleInventory = [
    {
        id: 'item-001',
        name: 'Nitrile Gloves (Box of 100)',
        type: 'PPE',
        location: { latitude: 40.7128, longitude: -74.0060 },
        count: 240,
        minCount: 50,
        expirationDate: '2028-03-15',
    },
    {
        id: 'item-002',
        name: 'Sterile Gauze Pads 4x4',
        type: 'Wound Care',
        location: { latitude: 40.7128, longitude: -74.0060 },
        count: 35,
        minCount: 100,
        expirationDate: '2027-08-01',
    },
    {
        id: 'item-003',
        name: 'Oral Rehydration Salts',
        type: 'Medication',
        location: { latitude: 40.7128, longitude: -74.0060 },
        count: 500,
        minCount: 200,
        expirationDate: '2026-11-20',
    },
    {
        id: 'item-004',
        name: 'Disposable Syringes 5mL',
        type: 'Injection Supplies',
        location: { latitude: 40.7128, longitude: -74.0060 },
        count: 0,
        minCount: 150,
        expirationDate: '2029-01-10',
    },
    {
        id: 'item-005',
        name: 'Amoxicillin 500mg (Bottle)',
        type: 'Medication',
        location: { latitude: 40.7128, longitude: -74.0060 },
        count: 80,
        minCount: 40,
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
    helper.accessor('name', {
        header: 'Item',
        sortFn: 'text',
    }),
    helper.accessor('type', {
        header: 'type',
        sortFn: 'text',
        filterFn: 'equalsString',
    }),
    helper.accessor('location', {
        header: 'Location',
        enableSorting: false,
        enableGlobalFilter: false,
        cell: ({ getValue }) => {
            const loc = getValue();
            return loc ? `${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)}` : '—';
        },
    }),
    helper.accessor('count', {
        header: 'Count',
        sortFn: 'basic',
        enableGlobalFilter: false,
        meta: { className: 'text-end' },
    }),
    helper.accessor('minCount', {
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

function getStatusRank(label) {
    return STATUSES.findIndex((status) => status.label === label);
}

function StatusBadge({ label }) {
    const status = STATUSES[getStatusRank(label)];
    return <Badge bg={status.bg} text={status.text}>{label}</Badge>;
}

//ordered from most to least urgent, which is also the sort order for the Status column
const STATUSES = [
    { label: 'Expired', bg: 'danger' },
    { label: 'Out of Stock', bg: 'dark' },
    { label: 'Expiring Soon', bg: 'warning', text: 'dark' },
    { label: 'Low Stock', bg: 'info', text: 'dark' },
    { label: 'In Stock', bg: 'success' },
];

// Each item gets one status: the most urgent one that applies
function getStatus(item) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const daysLeft = (parseDate(item.expirationDate) - today) / MS_PER_DAY;

    if (daysLeft < 0) return 'Expired';
    if (item.count === 0) return 'Out of Stock';
    if (daysLeft <= EXPIRING_SOON_DAYS) return 'Expiring Soon';
    if (item.count < item.minCount) return 'Low Stock';
    return 'In Stock';
}

const initialState = {
    sorting: [{ id: 'expirationDate', desc: false }],
    pagination: { pageIndex: 0, pageSize: 10 },
};

const getRowId = (item) => item.id;

const EXPIRING_SOON_DAYS = 90;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

//T00:00:00 keeps the date in local time
function parseDate(dateString) {
    return new Date(`${dateString}T00:00:00`);
}

export default function Inventory() {
    const [inventory] = useState(sampleInventory);

    const table = useTable({ features, columns, data: inventory, initialState, getRowId });

    const statusCounts = {};
    inventory.forEach((item) => {
        const status = getStatus(item);
        statusCounts[status] = (statusCounts[status] ?? 0) + 1;
    });

    const summaryCards = [
        { title: 'Total Items', count: inventory.length, color: 'primary' },
        {
            title: 'Low or Out of Stock',
            count: (statusCounts['Low Stock'] ?? 0) + (statusCounts['Out of Stock'] ?? 0),
            color: 'info',
        },
        { title: 'Expiring Soon', count: statusCounts['Expiring Soon'] ?? 0, color: 'warning' },
        { title: 'Expired', count: statusCounts['Expired'] ?? 0, color: 'danger' },
    ];

    const categories = [...new Set(inventory.map((item) => item.type))].sort();
    const typeColumn = table.getColumn('type');
    const statusColumn = table.getColumn('status');
    const rows = table.getRowModel().rows;
    const filteredCount = table.getFilteredRowModel().rows.length;
    const { pageIndex } = table.state.pagination;

    return (
        <Container className="inventory_page">
            <h1 className="inventory_title">Donation Inventory</h1>

            <Row xs={2} lg={4} className="g-3 mb-4">
                {summaryCards.map((card) => (
                    <Col key={card.title}>
                        <Card border={card.color} className="h-100">
                            <Card.Body>
                                <div className="inventory_count">{card.count}</div>
                                <div className="text-muted">{card.title}</div>
                            </Card.Body>
                        </Card>
                    </Col>
                ))}
            </Row>

            <Row className="g-2 mb-3">
                <Col xs={12} md={6}>
                    <Form.Control
                        type="search"
                        placeholder="Search by item, type, or lot number..."
                        aria-label="Search inventory"
                        value={table.state.globalFilter ?? ''}
                        onChange={(event) => table.setGlobalFilter(event.target.value)}
                    />
                </Col>
                <Col xs={6} md={3}>
                    <Form.Select
                        aria-label="Filter by type"
                        value={typeColumn.getFilterValue() ?? ''}
                        onChange={(event) => typeColumn.setFilterValue(event.target.value || undefined)}
                    >
                        <option value="">All categories</option>
                        {categories.map((type) => (
                            <option key={type} value={type}>{type}</option>
                        ))}
                    </Form.Select>
                </Col>
                <Col xs={6} md={3}>
                    <Form.Select
                        aria-label="Filter by status"
                        value={statusColumn.getFilterValue() ?? ''}
                        onChange={(event) => statusColumn.setFilterValue(event.target.value || undefined)}
                    >
                        <option value="">All statuses</option>
                        {STATUSES.map((status) => (
                            <option key={status.label} value={status.label}>{status.label}</option>
                        ))}
                    </Form.Select>
                </Col>
            </Row>

            <Table responsive hover className="align-middle">
                <thead>
                    {table.getHeaderGroups().map((group) => (
                        <tr key={group.id}>
                            {group.headers.map((header) => {
                                const sorted = header.column.getIsSorted();
                                return (
                                    <th
                                        key={header.id}
                                        className={header.column.columnDef.meta?.className}
                                        aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none'}
                                    >
                                        <button
                                            type="button"
                                            className="inventory_sort"
                                            onClick={header.column.getToggleSortingHandler()}
                                        >
                                            <table.FlexRender header={header} />
                                            <span aria-hidden="true">
                                                {sorted === 'asc' ? ' ▲' : sorted === 'desc' ? ' ▼' : ''}
                                            </span>
                                        </button>
                                    </th>
                                );
                            })}
                        </tr>
                    ))}
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr key={row.id}>
                            {row.getAllCells().map((cell) => (
                                <td key={cell.id} className={cell.column.columnDef.meta?.className}>
                                    <table.FlexRender cell={cell} />
                                </td>
                            ))}
                        </tr>
                    ))}
                    {rows.length === 0 && (
                        <tr>
                            <td colSpan={columns.length} className="text-center text-muted py-4">
                                No matching items found.
                            </td>
                        </tr>
                    )}
                </tbody>
            </Table>

            <div className="d-flex justify-content-between align-items-center">
                <span className="text-muted">
                    Showing {rows.length} of {filteredCount} {filteredCount === 1 ? 'item' : 'items'}
                </span>
                <Pagination className="mb-0">
                    <Pagination.Prev
                        disabled={!table.getCanPreviousPage()}
                        onClick={() => table.previousPage()}
                    />
                    <Pagination.Item active>{pageIndex + 1}</Pagination.Item>
                    <Pagination.Next
                        disabled={!table.getCanNextPage()}
                        onClick={() => table.nextPage()}
                    />
                </Pagination>
            </div>
        </Container>
    );
}