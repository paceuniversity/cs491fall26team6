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
import { useEffect, useState } from 'react';
import { addSupply, getAllSupplies, removeSupply, updateSupply } from '../firebase/supplies';
import { useAuth } from '../contexts/authContext/useAuth';
import { Badge, Card, Col, Container, Form, Pagination, Row, Table, Button } from 'react-bootstrap';
import AddSupplyModal from './AddSupplyModal';
import SupplyRequestsTable from './SupplyRequestsTable';
import RemoveSupplyModal from './RemoveSupplyModal';
import TransferSupplyModal from './TransferSupplyModal';
import TransferHistory from './TransferHistory';
import { getAllTransfers, recordTransfer } from '../firebase/transfers';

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
        cell: ({ getValue }) => {
            const date = getValue();
            return date ? parseDate(date).toLocaleDateString() : '—';
        },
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
    const [inventory, setInventory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);
    //the item waiting for the user to confirm removal, or null when the remove modal is closed
    const [supplyToRemove, setSupplyToRemove] = useState(null);
    //the item being edited, or null when the edit modal is closed
    const [supplyToEdit, setSupplyToEdit] = useState(null);
    //the item being sent to another organization, or null when the transfer modal is closed
    const [supplyToTransfer, setSupplyToTransfer] = useState(null);
    const [transfers, setTransfers] = useState([]);
    const [transfersLoading, setTransfersLoading] = useState(true);
    const [transfersError, setTransfersError] = useState('');
    const { currentUser } = useAuth();

    //only the user who added an item may edit or remove it (matches the Firestore rules)
    const canManage = (supply) => Boolean(currentUser) && supply.createdBy === currentUser.uid;

    const handleAdd = async (fields) => {
        if (!currentUser) throw new Error('You must be signed in to add an item.');
        const supply = await addSupply(currentUser.uid, fields);
        setInventory((items) => [...items, supply]);
    };

    const handleEdit = async (fields) => {
        const changes = await updateSupply(supplyToEdit.id, fields);
        setInventory((items) => items.map((item) =>
            item.id === supplyToEdit.id ? { ...item, ...changes } : item));
    };

    const handleRemove = async (supply) => {
        await removeSupply(supply.id);
        setInventory((items) => items.filter((item) => item.id !== supply.id));
    };

    const handleTransfer = async (details) => {
        const { remaining, ...transfer } = await recordTransfer(details);
        setInventory((items) => items.map((item) =>
            item.id === details.supply.id ? { ...item, count: remaining } : item));
        setTransfers((list) => [transfer, ...list]);
    };

    useEffect(() => {
        let active = true;

        getAllTransfers()
            .then((list) => {
                if (active) setTransfers(list);
            })
            .catch((err) => {
                console.error('Error fetching transfers:', err);
                if (active) setTransfersError('Unable to load transfer history.');
            })
            .finally(() => {
                if (active) setTransfersLoading(false);
            });

        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        let active = true;

        getAllSupplies()
            .then((supplies) => {
                if (active) setInventory(supplies);
            })
            .catch((err) => {
                console.error('Error fetching supplies:', err);
                if (active) setError('Unable to load inventory.');
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, []);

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
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                <h1 className="inventory_title">Donation Inventory</h1>
                <Button onClick={() => setShowAddModal(true)}>+ Add item</Button>
            </div>
            <SupplyRequestsTable title="Supplies needed by organizations" />

            <h2 className="h4">Available donation inventory</h2>
            {loading && <p role="status" className="text-muted">Loading inventory...</p>}
            {error && <p role="alert" className="text-danger">{error}</p>}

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
                <Col xs={12} sm={6} md={3}>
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
                <Col xs={12} sm={6} md={3}>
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
                            <th className="text-end">Actions</th>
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
                            <td className="text-end">
                                {canManage(row.original) && (
                                    <div className="d-inline-flex gap-2">
                                        <Button
                                            variant="outline-success"
                                            size="sm"
                                            aria-label={`Send ${row.original.name} to another organization`}
                                            disabled={row.original.count === 0}
                                            onClick={() => setSupplyToTransfer(row.original)}
                                        >
                                            Send
                                        </Button>
                                        <Button
                                            variant="outline-primary"
                                            size="sm"
                                            aria-label={`Edit ${row.original.name}`}
                                            onClick={() => setSupplyToEdit(row.original)}
                                        >
                                            Edit
                                        </Button>
                                        <Button
                                            variant="outline-danger"
                                            size="sm"
                                            aria-label={`Remove ${row.original.name}`}
                                            onClick={() => setSupplyToRemove(row.original)}
                                        >
                                            Remove
                                        </Button>
                                    </div>
                                )}
                            </td>
                        </tr>
                    ))}
                    {!loading && rows.length === 0 && (
                        <tr>
                            <td colSpan={columns.length + 1} className="text-center text-muted py-4">
                                No matching items found.
                            </td>
                        </tr>
                    )}
                </tbody>
            </Table>

            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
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

            <TransferHistory
                transfers={transfers}
                loading={transfersLoading}
                error={transfersError}
                currentUid={currentUser?.uid}
            />

            <AddSupplyModal
                show={showAddModal}
                onHide={() => setShowAddModal(false)}
                onSave={handleAdd}
                categories={categories}
            />

            <AddSupplyModal
                show={supplyToEdit !== null}
                onHide={() => setSupplyToEdit(null)}
                onSave={handleEdit}
                categories={categories}
                supply={supplyToEdit}
            />

            <RemoveSupplyModal
                show={supplyToRemove !== null}
                onHide={() => setSupplyToRemove(null)}
                onRemove={handleRemove}
                supply={supplyToRemove}
            />

            <TransferSupplyModal
                show={supplyToTransfer !== null}
                onHide={() => setSupplyToTransfer(null)}
                onTransfer={handleTransfer}
                supply={supplyToTransfer}
                currentUid={currentUser?.uid}
            />
        </Container>
    );
}
