import { useCallback, useEffect, useState } from "react";
import AdminSidebar from "../../components/admin/AdminSidebar";

const API_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

type TicketStatus = "Pending" | "Confirmed" | "Cancelled";
type SortKey =
    | "ticket"
    | "attendee"
    | "event"
    | "type"
    | "price"
    | "status";

type SortDirection = "asc" | "desc";

interface Person {
    _id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    phoneNumbers?: string[];
}

interface EventInfo {
    _id: string;
    title?: string;
    venue?: string;
    location?: string;
    eventDate?: string;
    totalSeats?: number;
}

interface Organization {
    _id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
}

interface Ticket {
    _id: string;
    user: Person | string;
    event: EventInfo | string;
    organization?: Organization | string;
    ticketType: string;
    seat?: string;
    price: number;
    qrToken?: string;
    status: TicketStatus;
    date?: string;
}

interface Payment {
    _id: string;
    tranId?: string;
    amount: number;
    method?: string;
    status: string;
    date?: string;
    valId?: string;
    bankTranId?: string;
}

const STATUSES: TicketStatus[] = [
    "Pending",
    "Confirmed",
    "Cancelled"
];

const formatDate = (date?: string) => {
    if (!date) return "Not available";

    const value = new Date(date);

    if (Number.isNaN(value.getTime())) return "Not available";

    return value.toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
};

const getPersonName = (person: Person | string) => {
    if (typeof person === "string") return "Unknown attendee";

    return `${person.firstName || ""} ${person.lastName || ""}`.trim()
        || person.email
        || "Unknown attendee";
};

const getEventName = (event: EventInfo | string) => {
    if (typeof event === "string") return "Unknown event";
    return event.title || "Unknown event";
};

const getStatusStyle = (status: TicketStatus) => {
    switch (status) {
        case "Confirmed":
            return "bg-green-50 text-green-700";
        case "Cancelled":
            return "bg-red-50 text-red-700";
        default:
            return "bg-amber-50 text-amber-700";
    }
};

const AdminTickets = () => {
    const [tickets, setTickets] = useState<Ticket[]>([]);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalTickets, setTotalTickets] = useState(0);

    // Table sorting
    const [sortKey, setSortKey] = useState<SortKey>("ticket");
    const [sortDirection, setSortDirection] =
        useState<SortDirection>("asc");

    const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
    const [payments, setPayments] = useState<Payment[]>([]);
    const [detailsLoading, setDetailsLoading] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const getHeaders = () => {
        const token = localStorage.getItem("adminToken");

        if (!token) {
            window.location.href = "/admin/login";
            throw new Error("Admin session not found. Please log in again.");
        }

        return {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        };
    };

    const handleUnauthorized = (status: number) => {
        if (status === 401 || status === 403) {
            localStorage.removeItem("adminToken");
            localStorage.removeItem("adminUser");
            window.location.href = "/admin/login";
        }
    };

    const loadTickets = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            // Fetch every matching page before sorting. Sorting only the 10
            // records returned for the current server page gives an incomplete result.
            const params = new URLSearchParams({
                page: "1",
                limit: "10",
                search
            });

            if (statusFilter) {
                params.set("status", statusFilter);
            }

            const firstResponse = await fetch(
                `${API_URL}/api/admin/tickets?${params.toString()}`,
                { headers: getHeaders() }
            );

            handleUnauthorized(firstResponse.status);

            const firstData = await firstResponse.json();

            if (!firstResponse.ok || !firstData.success) {
                throw new Error(firstData.message || "Could not load tickets.");
            }

            const pageCount = Math.max(1, firstData.pagination?.totalPages || 1);
            const allTickets: Ticket[] = [...(firstData.tickets || [])];

            if (pageCount > 1) {
                const remainingPages = await Promise.all(
                    Array.from({ length: pageCount - 1 }, (_, index) => index + 2)
                        .map(async pageNumber => {
                            const pageParams = new URLSearchParams(params);
                            pageParams.set("page", String(pageNumber));

                            const response = await fetch(
                                `${API_URL}/api/admin/tickets?${pageParams.toString()}`,
                                { headers: getHeaders() }
                            );

                            handleUnauthorized(response.status);

                            const data = await response.json();

                            if (!response.ok || !data.success) {
                                throw new Error(data.message || `Could not load ticket page ${pageNumber}.`);
                            }

                            return (data.tickets || []) as Ticket[];
                        })
                );

                remainingPages.forEach(pageTickets => allTickets.push(...pageTickets));
            }

            setTickets(allTickets);
            setTotalTickets(firstData.pagination?.total ?? allTickets.length);
            setTotalPages(Math.max(1, Math.ceil(allTickets.length / 10)));
            setPage(1);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Could not load tickets."
            );
        } finally {
            setLoading(false);
        }
    }, [search, statusFilter]);

    useEffect(() => {
        loadTickets();
    }, [loadTickets]);

    // Toggle ascending and descending when the same header is clicked.
    const handleSort = (key: SortKey) => {
        if (sortKey === key) {
            setSortDirection(prev =>
                prev === "asc" ? "desc" : "asc"
            );
        } else {
            setSortKey(key);
            setSortDirection("asc");
        }

        // Show the first page of the newly sorted full result set.
        setPage(1);
    };

    // Sort the complete filtered ticket collection, then paginate the result.
    const sortedTickets = [...tickets].sort((a, b) => {
        let comparison = 0;

        switch (sortKey) {
            case "ticket":
                comparison = a._id.localeCompare(b._id);
                break;

            case "attendee":
                comparison = getPersonName(a.user).localeCompare(
                    getPersonName(b.user),
                    undefined,
                    { sensitivity: "base" }
                );
                break;

            case "event":
                comparison = getEventName(a.event).localeCompare(
                    getEventName(b.event),
                    undefined,
                    { sensitivity: "base" }
                );
                break;

            case "type":
                comparison = `${a.ticketType} ${a.seat || ""}`.localeCompare(
                    `${b.ticketType} ${b.seat || ""}`,
                    undefined,
                    { sensitivity: "base" }
                );
                break;

            case "price":
                comparison = Number(a.price || 0) - Number(b.price || 0);
                break;

            case "status":
                comparison = a.status.localeCompare(b.status);
                break;
        }

        return sortDirection === "asc" ? comparison : -comparison;
    });

    const paginatedTickets = sortedTickets.slice((page - 1) * 10, page * 10);

    const getSortIcon = (key: SortKey) => {
        if (sortKey !== key) {
            return <i className="fas fa-sort ml-1 text-gray-400" />;
        }

        return sortDirection === "asc"
            ? <i className="fas fa-sort-up ml-1 text-[#B18D58]" />
            : <i className="fas fa-sort-down ml-1 text-[#B18D58]" />;
    };

    const openTicketDetails = async (ticket: Ticket) => {
        setSelectedTicket(ticket);
        setPayments([]);
        setDetailsLoading(true);
        setError("");

        try {
            const response = await fetch(
                `${API_URL}/api/admin/tickets/${ticket._id}`,
                { headers: getHeaders() }
            );

            handleUnauthorized(response.status);

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Could not load ticket details.");
            }

            setSelectedTicket(data.ticket);
            setPayments(data.payments || []);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not load ticket details."
            );
        } finally {
            setDetailsLoading(false);
        }
    };

    const updateStatus = async (
        ticket: Ticket,
        newStatus: TicketStatus
    ) => {
        if (ticket.status === newStatus) return;

        if (ticket.status === "Cancelled" && newStatus !== "Cancelled") {
            setError("A cancelled ticket cannot be reactivated.");
            return;
        }

        const confirmed = window.confirm(
            `Change this ticket's status from ${ticket.status} to ${newStatus}?`
        );

        if (!confirmed) return;

        try {
            setUpdating(true);
            setError("");
            setSuccess("");

            const response = await fetch(
                `${API_URL}/api/admin/tickets/${ticket._id}/status`,
                {
                    method: "PATCH",
                    headers: getHeaders(),
                    body: JSON.stringify({ status: newStatus })
                }
            );

            handleUnauthorized(response.status);

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Could not update ticket status.");
            }

            setSuccess(data.message || "Ticket status updated.");

            if (selectedTicket?._id === ticket._id && data.ticket) {
                setSelectedTicket(data.ticket);
            }

            await loadTickets();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not update ticket status."
            );
        } finally {
            setUpdating(false);
        }
    };

    const closeDetails = () => {
        setSelectedTicket(null);
        setPayments([]);
        setError("");
    };

    return (
        <div className="min-h-screen flex bg-[#F5F5F2]">
            <AdminSidebar />

            <main className="flex-1 min-w-0 p-5 md:p-8">
                <div className="max-w-7xl mx-auto">

                    {/* Heading */}
                    <div className="mb-8">
                        <p className="text-sm text-[#B18D58] font-semibold tracking-wider uppercase">
                            Administration12
                        </p>

                        <h1 className="text-3xl font-bold text-[#302447] mt-1">
                            Ticket Management
                        </h1>

                        <p className="text-gray-500 mt-2">
                            Review bookings, inspect ticket details, and manage ticket statuses.
                        </p>
                    </div>

                    {/* Messages */}
                    {success && (
                        <div className="mb-5 p-4 rounded-lg bg-green-50 border border-green-200 text-green-700">
                            <i className="fas fa-check-circle mr-2"></i>
                            {success}
                        </div>
                    )}

                    {error && !selectedTicket && (
                        <div className="mb-5 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700">
                            {error}
                        </div>
                    )}

                    {/* Summary */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-xl bg-[#E8E7E3] text-[#302447] flex items-center justify-center text-xl">
                                    <i className="fas fa-ticket-alt"></i>
                                </div>

                                <div>
                                    <p className="text-sm text-gray-500">
                                        Matching Tickets
                                    </p>
                                    <p className="text-2xl font-bold text-[#302447]">
                                        {totalTickets}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-xl bg-green-50 text-green-700 flex items-center justify-center text-xl">
                                    <i className="fas fa-check-circle"></i>
                                </div>

                                <div>
                                    <p className="text-sm text-gray-500">
                                        Current Filter
                                    </p>
                                    <p className="text-lg font-bold text-[#302447]">
                                        {statusFilter || "All statuses"}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Ticket table */}
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                        <div className="p-5 border-b border-gray-200 flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
                            <h2 className="text-lg font-semibold text-[#302447]">
                                All Tickets
                            </h2>

                            <div className="flex flex-col sm:flex-row gap-3">
                                <div className="relative w-full sm:w-72">
                                    <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>

                                    <input
                                        type="text"
                                        value={search}
                                        onChange={e => {
                                            setSearch(e.target.value);
                                            setPage(1);
                                        }}
                                        placeholder="Search attendee, event, seat..."
                                        className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#587795]"
                                    />
                                </div>

                                <select
                                    value={statusFilter}
                                    onChange={e => {
                                        setStatusFilter(e.target.value);
                                        setPage(1);
                                    }}
                                    className="border border-gray-300 rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-[#587795]"
                                >
                                    <option value="">All statuses</option>
                                    {STATUSES.map(status => (
                                        <option key={status} value={status}>
                                            {status}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-[#F5F5F2] text-gray-600 text-sm">
                                    <tr>
                                        <th
                                            onClick={() => handleSort("ticket")}
                                            className="px-5 py-4 font-semibold cursor-pointer select-none"
                                        >
                                            Ticket {getSortIcon("ticket")}
                                        </th>

                                        <th
                                            onClick={() => handleSort("attendee")}
                                            className="px-5 py-4 font-semibold cursor-pointer select-none"
                                        >
                                            Attendee {getSortIcon("attendee")}
                                        </th>

                                        <th
                                            onClick={() => handleSort("event")}
                                            className="px-5 py-4 font-semibold cursor-pointer select-none"
                                        >
                                            Event {getSortIcon("event")}
                                        </th>

                                        <th
                                            onClick={() => handleSort("type")}
                                            className="px-5 py-4 font-semibold cursor-pointer select-none"
                                        >
                                            Type / Seat {getSortIcon("type")}
                                        </th>

                                        <th
                                            onClick={() => handleSort("price")}
                                            className="px-5 py-4 font-semibold cursor-pointer select-none"
                                        >
                                            Price {getSortIcon("price")}
                                        </th>

                                        <th
                                            onClick={() => handleSort("status")}
                                            className="px-5 py-4 font-semibold cursor-pointer select-none"
                                        >
                                            Status {getSortIcon("status")}
                                        </th>

                                        <th className="px-5 py-4 font-semibold text-center">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-gray-100">
                                    {loading ? (
                                        <tr>
                                            <td colSpan={7} className="text-center py-12 text-gray-500">
                                                <i className="fas fa-spinner fa-spin mr-2"></i>
                                                Loading tickets...
                                            </td>
                                        </tr>
                                    ) : tickets.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="text-center py-12 text-gray-500">
                                                No tickets found.
                                            </td>
                                        </tr>
                                    ) : (
                                        paginatedTickets.map(ticket => (
                                            <tr key={ticket._id} className="hover:bg-gray-50">
                                                <td className="px-5 py-4">
                                                    <p className="font-semibold text-[#302447]">
                                                        #{ticket._id.slice(-8).toUpperCase()}
                                                    </p>
                                                    <p className="text-xs text-gray-400">
                                                        {formatDate(ticket.date)}
                                                    </p>
                                                </td>

                                                <td className="px-5 py-4">
                                                    <p className="font-medium text-gray-800">
                                                        {getPersonName(ticket.user)}
                                                    </p>
                                                    <p className="text-xs text-gray-500">
                                                        {typeof ticket.user === "string"
                                                            ? ""
                                                            : ticket.user.email || ""}
                                                    </p>
                                                </td>

                                                <td className="px-5 py-4">
                                                    <p className="font-medium text-gray-800">
                                                        {getEventName(ticket.event)}
                                                    </p>
                                                    <p className="text-xs text-gray-500">
                                                        {typeof ticket.event === "string"
                                                            ? ""
                                                            : ticket.event.venue || ""}
                                                    </p>
                                                </td>

                                                <td className="px-5 py-4">
                                                    <p className="text-sm font-medium text-gray-800">
                                                        {ticket.ticketType}
                                                    </p>
                                                    <p className="text-xs text-gray-500">
                                                        Seat: {ticket.seat || "Not assigned"}
                                                    </p>
                                                </td>

                                                <td className="px-5 py-4 text-sm font-medium text-gray-700 whitespace-nowrap">
                                                    ৳{Number(ticket.price || 0).toLocaleString()}
                                                </td>

                                                <td className="px-5 py-4">
                                                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusStyle(ticket.status)}`}>
                                                        {ticket.status}
                                                    </span>
                                                </td>

                                                <td className="px-5 py-4">
                                                    <div className="flex items-center justify-center gap-2">
                                                        <button
                                                            onClick={() => openTicketDetails(ticket)}
                                                            title="View ticket"
                                                            className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100"
                                                        >
                                                            <i className="fas fa-eye"></i>
                                                        </button>

                                                        <select
                                                            value={ticket.status}
                                                            disabled={updating || ticket.status === "Cancelled"}
                                                            onChange={e => updateStatus(
                                                                ticket,
                                                                e.target.value as TicketStatus
                                                            )}
                                                            title="Update status"
                                                            className="max-w-[125px] border border-gray-300 rounded-lg px-2 py-2 text-xs outline-none disabled:opacity-50"
                                                        >
                                                            {STATUSES.map(status => (
                                                                <option key={status} value={status}>
                                                                    {status}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        <div className="p-5 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                            <p className="text-sm text-gray-500">
                                Page {page} of {totalPages} · {totalTickets} tickets
                            </p>

                            <div className="flex gap-2">
                                <button
                                    disabled={page <= 1 || loading}
                                    onClick={() => setPage(p => p - 1)}
                                    className="px-4 py-2 rounded-lg border border-gray-300 text-sm disabled:opacity-40 hover:bg-gray-50"
                                >
                                    Previous
                                </button>

                                <button
                                    disabled={page >= totalPages || loading}
                                    onClick={() => setPage(p => p + 1)}
                                    className="px-4 py-2 rounded-lg border border-gray-300 text-sm disabled:opacity-40 hover:bg-gray-50"
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            {/* Ticket details modal */}
            {selectedTicket && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
                        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-bold text-[#302447]">
                                    Ticket Details
                                </h2>
                                <p className="text-sm text-gray-500 mt-1">
                                    #{selectedTicket._id}
                                </p>
                            </div>

                            <button
                                onClick={closeDetails}
                                className="text-gray-400 hover:text-gray-700 text-xl"
                            >
                                <i className="fas fa-times"></i>
                            </button>
                        </div>

                        <div className="p-6 space-y-5">
                            {detailsLoading ? (
                                <div className="py-10 text-center text-gray-500">
                                    <i className="fas fa-spinner fa-spin mr-2"></i>
                                    Loading ticket details...
                                </div>
                            ) : (
                                <>
                                    {error && (
                                        <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">
                                            {error}
                                        </div>
                                    )}

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                        <div>
                                            <p className="text-gray-500">Ticket ID</p>
                                            <p className="font-medium text-gray-800 break-all">
                                                {selectedTicket._id}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-gray-500">Status</p>
                                            <span className={`inline-block mt-1 px-3 py-1 rounded-full text-xs font-medium ${getStatusStyle(selectedTicket.status)}`}>
                                                {selectedTicket.status}
                                            </span>
                                        </div>

                                        <div>
                                            <p className="text-gray-500">Attendee</p>
                                            <p className="font-medium text-gray-800">
                                                {getPersonName(selectedTicket.user)}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-gray-500">Attendee Email</p>
                                            <p className="font-medium text-gray-800">
                                                {typeof selectedTicket.user === "string"
                                                    ? "Not available"
                                                    : selectedTicket.user.email || "Not available"}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-gray-500">Event</p>
                                            <p className="font-medium text-gray-800">
                                                {getEventName(selectedTicket.event)}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-gray-500">Event Date</p>
                                            <p className="font-medium text-gray-800">
                                                {typeof selectedTicket.event === "string"
                                                    ? "Not available"
                                                    : formatDate(selectedTicket.event.eventDate)}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-gray-500">Venue</p>
                                            <p className="font-medium text-gray-800">
                                                {typeof selectedTicket.event === "string"
                                                    ? "Not available"
                                                    : selectedTicket.event.venue || "Not available"}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-gray-500">Ticket Type</p>
                                            <p className="font-medium text-gray-800">
                                                {selectedTicket.ticketType}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-gray-500">Seat</p>
                                            <p className="font-medium text-gray-800">
                                                {selectedTicket.seat || "Not assigned"}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-gray-500">Booking Date</p>
                                            <p className="font-medium text-gray-800">
                                                {formatDate(selectedTicket.date)}
                                            </p>
                                        </div>
                                    </div>

                                    <div>
                                        <p className="text-gray-500 text-sm mb-1">
                                            QR Token
                                        </p>
                                        <p className="font-mono text-xs break-all bg-[#F5F5F2] rounded-lg p-3">
                                            {selectedTicket.qrToken || "No QR token stored"}
                                        </p>
                                    </div>

                                    <div className="border-t border-gray-200 pt-4">
                                        <h3 className="font-semibold text-[#302447] mb-3">
                                            Linked Payments
                                        </h3>

                                        {payments.length === 0 ? (
                                            <p className="text-sm text-gray-500">
                                                No linked payment records found.
                                            </p>
                                        ) : (
                                            <div className="space-y-3">
                                                {payments.map(payment => (
                                                    <div
                                                        key={payment._id}
                                                        className="bg-[#F5F5F2] rounded-lg p-4"
                                                    >
                                                        <div className="flex flex-wrap justify-between gap-2">
                                                            <p className="font-medium text-sm text-[#302447]">
                                                                {payment.tranId || payment._id}
                                                            </p>
                                                            <span className="text-xs px-2 py-1 rounded-full bg-white">
                                                                {payment.status}
                                                            </span>
                                                        </div>

                                                        <div className="flex flex-wrap justify-between gap-2 mt-2 text-sm text-gray-600">
                                                            <span>
                                                                ৳{Number(payment.amount || 0).toLocaleString()}
                                                            </span>
                                                            <span>
                                                                {payment.method || "Payment method unavailable"}
                                                            </span>
                                                        </div>

                                                        <p className="text-xs text-gray-500 mt-2">
                                                            {formatDate(payment.date)}
                                                        </p>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    <div className="border-t border-gray-200 pt-4">
                                        <p className="font-semibold text-[#302447] mb-3">
                                            Update Ticket Status
                                        </p>

                                        <div className="flex flex-col sm:flex-row gap-3">
                                            <select
                                                value={selectedTicket.status}
                                                disabled={updating || selectedTicket.status === "Cancelled"}
                                                onChange={e => updateStatus(
                                                    selectedTicket,
                                                    e.target.value as TicketStatus
                                                )}
                                                className="flex-1 border border-gray-300 rounded-lg p-3 outline-none focus:ring-2 focus:ring-[#587795] disabled:opacity-50"
                                            >
                                                {STATUSES.map(status => (
                                                    <option key={status} value={status}>
                                                        {status}
                                                    </option>
                                                ))}
                                            </select>

                                            {updating && (
                                                <span className="text-sm text-gray-500 self-center">
                                                    Updating...
                                                </span>
                                            )}
                                        </div>

                                        {selectedTicket.status === "Cancelled" && (
                                            <p className="text-xs text-red-600 mt-2">
                                                Cancelled tickets cannot be reactivated.
                                            </p>
                                        )}

                                        <p className="text-xs text-gray-500 mt-3">
                                            Changing ticket status does not automatically refund the payment.
                                        </p>
                                    </div>
                                </>
                            )}
                        </div>

                        <div className="px-6 pb-6 flex justify-end">
                            <button
                                onClick={closeDetails}
                                className="px-5 py-2.5 rounded-lg bg-[#302447] text-white hover:bg-[#44345F]"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminTickets;