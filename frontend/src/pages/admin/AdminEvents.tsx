import { useCallback, useEffect, useState } from "react";
import AdminSidebar from "../../components/admin/AdminSidebar";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");

const CATEGORIES = [
    "Exhibition",
    "Technology",
    "Academic",
    "Cultural",
    "Children",
    "Anime",
    "Concert",
    "Drama",
    "Sports",
    "Other"
];

// Keep these values consistent with TICKET_TYPES in your Ticket model.
const TICKET_TYPES = ["Early Bird", "Regular", "Premium"];

type SortKey = "title" | "category" | "organization" | "eventDate" | "totalSeats";

interface Organization {
    _id: string;
    orgName: string;
    shortName: string;
    email: string;
}

interface TicketType {
    name: string;
    price: number;
    quantity: number;
    _id?: string;
}

interface EventData {
    _id: string;
    title: string;
    venue: string;
    location: string;
    category: string;
    tags: string[];
    description: string;
    image: string;
    eventDate: string;
    totalSeats: number;
    occupiedSeats: number;
    ticketTypes: TicketType[];
    organization: Organization | string;
}

interface EventForm {
    title: string;
    venue: string;
    location: string;
    category: string;
    tags: string;
    description: string;
    image: string;
    eventDate: string;
    totalSeats: string;
    organization: string;
    ticketTypes: TicketType[];
}

const emptyForm: EventForm = {
    title: "",
    venue: "",
    location: "",
    category: "Other",
    tags: "",
    description: "",
    image: "/assets/e2.webp",
    eventDate: "",
    totalSeats: "100",
    organization: "",
    ticketTypes: [
        { name: "Regular", price: 300, quantity: 100 }
    ]
};

const getOrganizationName = (
    organization: Organization | string | null | undefined
): string => {
    if (!organization) return "Unknown Organization";

    if (typeof organization === "string") {
        return organization;
    }

    return (
        organization.orgName ||
        organization.shortName ||
        "Unknown Organization"
    );
};

const formatDate = (date: string) => {
    if (!date) return "Not set";

    return new Date(date).toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
};

const toDateTimeLocal = (date: string) => {
    if (!date) return "";

    const value = new Date(date);
    const offset = value.getTimezoneOffset() * 60000;

    return new Date(value.getTime() - offset)
        .toISOString()
        .slice(0, 16);
};

const AdminEvents = () => {
    const [events, setEvents] = useState<EventData[]>([]);
    const [organizations, setOrganizations] = useState<Organization[]>([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalEvents, setTotalEvents] = useState(0);

    const [modal, setModal] = useState<"add" | "edit" | "view" | null>(null);
    const [selectedEvent, setSelectedEvent] = useState<EventData | null>(null);
    const [form, setForm] = useState<EventForm>(emptyForm);

    const [activity, setActivity] = useState({
        tickets: 0,
        payments: 0,
        feedback: 0
    });

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Sorting state
    const [sortConfig, setSortConfig] = useState<{
        key: SortKey;
        direction: "asc" | "desc";
    } | null>(null);

    // Toggle ascending / descending when a table header is clicked.
    const handleSort = (key: SortKey) => {
        setSortConfig(previous => ({
            key,
            direction:
                previous?.key === key && previous.direction === "asc"
                    ? "desc"
                    : "asc"
        }));
        setPage(1);
    };

    // Sort every matching event, then show the requested page.
    const sortedEvents = [...events].sort((a, b) => {
        if (!sortConfig) return 0;

        let valueA: string | number;
        let valueB: string | number;

        switch (sortConfig.key) {
            case "title":
                valueA = a.title || "";
                valueB = b.title || "";
                break;

            case "category":
                valueA = a.category || "";
                valueB = b.category || "";
                break;

            case "organization":
                valueA = getOrganizationName(a.organization);
                valueB = getOrganizationName(b.organization);
                break;

            case "eventDate":
                valueA = new Date(a.eventDate).getTime();
                valueB = new Date(b.eventDate).getTime();
                break;

            case "totalSeats":
                valueA = a.totalSeats ?? 0;
                valueB = b.totalSeats ?? 0;
                break;
        }

        let comparison: number;

        if (typeof valueA === "string" && typeof valueB === "string") {
            comparison = valueA.localeCompare(valueB, undefined, {
                numeric: true,
                sensitivity: "base"
            });
        } else {
            comparison = Number(valueA) - Number(valueB);
        }

        return sortConfig.direction === "asc"
            ? comparison
            : -comparison;
    });

    const paginatedEvents = sortedEvents.slice((page - 1) * 10, page * 10);

    // Display sorting arrow on the currently selected column.
    const getSortIcon = (key: SortKey) => {
        if (sortConfig?.key !== key) {
            return null;
        }

        return (
            <i
                className={`fas ${
                    sortConfig.direction === "asc"
                        ? "fa-sort-up"
                        : "fa-sort-down"
                } ml-2`}
            ></i>
        );
    };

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

    const loadEvents = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            // Load all matching events first. The table is paginated only
            // after the full result set has been sorted.
            const firstResponse = await fetch(
                `${API_URL}/api/admin/events?page=1&limit=10&search=${encodeURIComponent(search)}`,
                { headers: getHeaders() }
            );

            handleUnauthorized(firstResponse.status);

            const firstData = await firstResponse.json();

            if (!firstResponse.ok || !firstData.success) {
                throw new Error(firstData.message || "Could not load events.");
            }

            const pageCount = Math.max(1, firstData.pagination?.totalPages || 1);
            const allEvents: EventData[] = [...(firstData.events || [])];

            if (pageCount > 1) {
                const remainingPages = await Promise.all(
                    Array.from({ length: pageCount - 1 }, (_, index) => index + 2)
                        .map(async pageNumber => {
                            const response = await fetch(
                                `${API_URL}/api/admin/events?page=${pageNumber}&limit=10&search=${encodeURIComponent(search)}`,
                                { headers: getHeaders() }
                            );

                            handleUnauthorized(response.status);

                            const data = await response.json();

                            if (!response.ok || !data.success) {
                                throw new Error(data.message || `Could not load event page ${pageNumber}.`);
                            }

                            return (data.events || []) as EventData[];
                        })
                );

                remainingPages.forEach(pageEvents => allEvents.push(...pageEvents));
            }

            setEvents(allEvents);
            setTotalPages(Math.max(1, Math.ceil(allEvents.length / 10)));
            setTotalEvents(firstData.pagination?.total ?? allEvents.length);
            setPage(1);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Something went wrong.");
        } finally {
            setLoading(false);
        }
    }, [search]);

    const loadOrganizations = async () => {
        try {
            const response = await fetch(
                `${API_URL}/api/admin/organizations?limit=100&page=1`,
                { headers: getHeaders() }
            );

            handleUnauthorized(response.status);

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Could not load organizations.");
            }

            setOrganizations(data.organizations || []);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not load organizations.");
        }
    };

    useEffect(() => {
        loadEvents();
    }, [loadEvents]);

    useEffect(() => {
        loadOrganizations();
    }, []);

    const updateForm = (field: keyof EventForm, value: any) => {
        setForm(previous => ({
            ...previous,
            [field]: value
        }));
    };

    const openAddModal = () => {
        setSelectedEvent(null);
        setForm({
            ...emptyForm,
            organization: organizations[0]?._id || ""
        });
        setError("");
        setSuccess("");
        setModal("add");
    };

    const openEditModal = (event: EventData) => {
        const organizationId =
            typeof event.organization === "string"
                ? event.organization
                : event.organization?._id || "";

        setSelectedEvent(event);

        setForm({
            title: event.title || "",
            venue: event.venue || "",
            location: event.location || "",
            category: event.category || "Other",
            tags: (event.tags || []).join(", "),
            description: event.description || "",
            image: event.image || "",
            eventDate: toDateTimeLocal(event.eventDate),
            totalSeats: String(event.totalSeats ?? 100),
            organization: organizationId,
            ticketTypes: event.ticketTypes?.length
                ? event.ticketTypes.map(ticket => ({
                    name: ticket.name,
                    price: ticket.price,
                    quantity: ticket.quantity
                }))
                : [{ name: "Regular", price: 300, quantity: 100 }]
        });

        setError("");
        setSuccess("");
        setModal("edit");
    };

    const openViewModal = async (event: EventData) => {
        setSelectedEvent(event);
        setModal("view");
        setError("");

        try {
            const response = await fetch(
                `${API_URL}/api/admin/events/${event._id}`,
                { headers: getHeaders() }
            );

            handleUnauthorized(response.status);

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Could not load event details.");
            }

            setSelectedEvent(data.event);
            setActivity(data.activity || {
                tickets: 0,
                payments: 0,
                feedback: 0
            });
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not load event details.");
        }
    };

    const addTicketType = () => {
        setForm(previous => ({
            ...previous,
            ticketTypes: [
                ...previous.ticketTypes,
                { name: "Regular", price: 300, quantity: 1 }
            ]
        }));
    };

    const removeTicketType = (index: number) => {
        if (form.ticketTypes.length <= 1) {
            setError("An event must have at least one ticket type.");
            return;
        }

        setForm(previous => ({
            ...previous,
            ticketTypes: previous.ticketTypes.filter((_, i) => i !== index)
        }));
    };

    const updateTicketType = (
        index: number,
        field: keyof TicketType,
        value: string | number
    ) => {
        setForm(previous => ({
            ...previous,
            ticketTypes: previous.ticketTypes.map((ticket, i) =>
                i === index
                    ? { ...ticket, [field]: value }
                    : ticket
            )
        }));
    };

    const saveEvent = async (e: React.FormEvent) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (!form.organization) {
            setError("Please select an organization.");
            return;
        }

        if (!form.ticketTypes.length) {
            setError("Add at least one ticket type.");
            return;
        }

        if (form.ticketTypes.some(ticket =>
            !ticket.name ||
            !Number.isFinite(Number(ticket.price)) ||
            Number(ticket.price) < 0 ||
            !Number.isInteger(Number(ticket.quantity)) ||
            Number(ticket.quantity) < 1
        )) {
            setError("Please check every ticket type's name, price, and quantity.");
            return;
        }

        const payload = {
            title: form.title.trim(),
            venue: form.venue.trim(),
            location: form.location.trim(),
            category: form.category,
            tags: form.tags.split(",").map(tag => tag.trim()).filter(Boolean),
            description: form.description.trim(),
            image: form.image.trim() || "/assets/e2.webp",
            eventDate: new Date(form.eventDate).toISOString(),
            totalSeats: Number(form.totalSeats),
            organization: form.organization,
            ticketTypes: form.ticketTypes.map(ticket => ({
                name: ticket.name,
                price: Number(ticket.price),
                quantity: Number(ticket.quantity)
            }))
        };

        if (!payload.title || !payload.venue || !payload.location ||
            !payload.description || !form.eventDate ||
            !Number.isInteger(payload.totalSeats) || payload.totalSeats < 1) {
            setError("Please complete all required fields with valid values.");
            return;
        }

        try {
            setSaving(true);

            const isEditing = modal === "edit";
            const url = isEditing
                ? `${API_URL}/api/admin/events/${selectedEvent?._id}`
                : `${API_URL}/api/admin/events`;

            const response = await fetch(url, {
                method: isEditing ? "PATCH" : "POST",
                headers: getHeaders(),
                body: JSON.stringify(payload)
            });

            handleUnauthorized(response.status);

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Could not save event.");
            }

            setSuccess(data.message || "Event saved successfully.");
            setModal(null);
            setPage(1);
            await loadEvents();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not save event.");
        } finally {
            setSaving(false);
        }
    };

    const deleteEvent = async (event: EventData) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${event.title}"?`
        );

        if (!confirmed) return;

        setError("");
        setSuccess("");

        try {
            const response = await fetch(
                `${API_URL}/api/admin/events/${event._id}`,
                {
                    method: "DELETE",
                    headers: getHeaders()
                }
            );

            handleUnauthorized(response.status);

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Could not delete event.");
            }

            setSuccess(data.message || "Event deleted successfully.");
            await loadEvents();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not delete event.");
        }
    };

    const closeModal = () => {
        setModal(null);
        setSelectedEvent(null);
        setError("");
    };

    return (
        <div className="min-h-screen flex bg-[#F5F5F2]">
            <AdminSidebar />

            <main className="flex-1 min-w-0 p-5 md:p-8">
                <div className="max-w-7xl mx-auto">

                    {/* Page heading */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                        <div>
                            <p className="text-sm text-[#B18D58] font-semibold tracking-wider uppercase">
                                Administration
                            </p>
                            <h1 className="text-3xl font-bold text-[#302447] mt-1">
                                Event Management
                            </h1>
                            <p className="text-gray-500 mt-2">
                                Create, view, update, and manage platform events.
                            </p>
                        </div>

                        <button
                            onClick={openAddModal}
                            className="bg-[#302447] hover:bg-[#44345F] text-white px-5 py-3 rounded-lg font-medium transition"
                        >
                            <i className="fas fa-plus mr-2"></i>
                            Add New Event
                        </button>
                    </div>

                    {/* Messages */}
                    {success && (
                        <div className="mb-5 p-4 rounded-lg bg-green-50 border border-green-200 text-green-700">
                            <i className="fas fa-check-circle mr-2"></i>
                            {success}
                        </div>
                    )}

                    {error && !modal && (
                        <div className="mb-5 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700">
                            {error}
                        </div>
                    )}

                    {/* Summary */}
                    <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm mb-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-[#E8E7E3] text-[#302447] flex items-center justify-center text-xl">
                                <i className="fas fa-calendar-alt"></i>
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">Total Events</p>
                                <p className="text-2xl font-bold text-[#302447]">
                                    {totalEvents}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Search and table */}
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                        <div className="p-5 border-b border-gray-200 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
                            <h2 className="text-lg font-semibold text-[#302447]">
                                All Events
                            </h2>

                            <div className="relative w-full sm:w-80">
                                <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
                                <input
                                    type="text"
                                    value={search}
                                    onChange={e => {
                                        setSearch(e.target.value);
                                        setPage(1);
                                    }}
                                    placeholder="Search title, venue, location..."
                                    className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#587795]"
                                />
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-[#F5F5F2] text-gray-600 text-sm">
                                    <tr>
                                        <th
                                            onClick={() => handleSort("title")}
                                            className="px-5 py-4 font-semibold cursor-pointer select-none"
                                        >
                                            Event
                                            {getSortIcon("title")}
                                        </th>

                                        <th
                                            onClick={() => handleSort("category")}
                                            className="px-5 py-4 font-semibold cursor-pointer select-none"
                                        >
                                            Category
                                            {getSortIcon("category")}
                                        </th>

                                        <th
                                            onClick={() => handleSort("organization")}
                                            className="px-5 py-4 font-semibold cursor-pointer select-none"
                                        >
                                            Organization
                                            {getSortIcon("organization")}
                                        </th>

                                        <th
                                            onClick={() => handleSort("eventDate")}
                                            className="px-5 py-4 font-semibold cursor-pointer select-none"
                                        >
                                            Date
                                            {getSortIcon("eventDate")}
                                        </th>

                                        <th
                                            onClick={() => handleSort("totalSeats")}
                                            className="px-5 py-4 font-semibold cursor-pointer select-none"
                                        >
                                            Seats
                                            {getSortIcon("totalSeats")}
                                        </th>

                                        <th className="px-5 py-4 font-semibold text-center">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-gray-100">
                                    {loading ? (
                                        <tr>
                                            <td colSpan={6} className="text-center py-12 text-gray-500">
                                                <i className="fas fa-spinner fa-spin mr-2"></i>
                                                Loading events...
                                            </td>
                                        </tr>
                                    ) : events.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="text-center py-12 text-gray-500">
                                                No events found.
                                            </td>
                                        </tr>
                                    ) : (
                                        paginatedEvents.map(event => (
                                            <tr key={event._id} className="hover:bg-gray-50">
                                                <td className="px-5 py-4">
                                                    <p className="font-semibold text-[#302447]">
                                                        {event.title}
                                                    </p>
                                                    <p className="text-sm text-gray-500">
                                                        {event.venue}
                                                    </p>
                                                </td>

                                                <td className="px-5 py-4">
                                                    <span className="px-3 py-1 rounded-full text-xs bg-[#E8E7E3] text-[#302447]">
                                                        {event.category}
                                                    </span>
                                                </td>

                                                <td className="px-5 py-4 text-sm text-gray-600">
                                                    {getOrganizationName(event.organization)}
                                                </td>

                                                <td className="px-5 py-4 text-sm text-gray-600 whitespace-nowrap">
                                                    {formatDate(event.eventDate)}
                                                </td>

                                                <td className="px-5 py-4 text-sm text-gray-600">
                                                    {event.occupiedSeats ?? 0} / {event.totalSeats}
                                                </td>

                                                <td className="px-5 py-4">
                                                    <div className="flex items-center justify-center gap-2">
                                                        <button
                                                            onClick={() => openViewModal(event)}
                                                            title="View"
                                                            className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100"
                                                        >
                                                            <i className="fas fa-eye"></i>
                                                        </button>

                                                        <button
                                                            onClick={() => openEditModal(event)}
                                                            title="Edit"
                                                            className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                                                        >
                                                            <i className="fas fa-edit"></i>
                                                        </button>

                                                        <button
                                                            onClick={() => deleteEvent(event)}
                                                            title="Delete"
                                                            className="w-9 h-9 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                                                        >
                                                            <i className="fas fa-trash"></i>
                                                        </button>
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
                                Page {page} of {totalPages} · {totalEvents} events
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

            {/* Add / Edit modal */}
            {(modal === "add" || modal === "edit") && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto shadow-2xl">
                        <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-6 py-5 flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-bold text-[#302447]">
                                    {modal === "add" ? "Create New Event" : "Edit Event"}
                                </h2>
                                <p className="text-sm text-gray-500 mt-1">
                                    Enter the event information below.
                                </p>
                            </div>

                            <button onClick={closeModal} className="text-gray-400 hover:text-gray-700 text-xl">
                                <i className="fas fa-times"></i>
                            </button>
                        </div>

                        <form onSubmit={saveEvent} className="p-6 space-y-6">
                            {error && (
                                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                                    {error}
                                </div>
                            )}

                            {/* Basic information */}
                            <section>
                                <h3 className="font-semibold text-[#302447] mb-4">
                                    Basic Information
                                </h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Event Title *
                                        </label>
                                        <input
                                            required
                                            value={form.title}
                                            onChange={e => updateForm("title", e.target.value)}
                                            className="w-full border border-gray-300 rounded-lg p-3 outline-none focus:ring-2 focus:ring-[#587795]"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Venue *
                                        </label>
                                        <input
                                            required
                                            value={form.venue}
                                            onChange={e => updateForm("venue", e.target.value)}
                                            className="w-full border border-gray-300 rounded-lg p-3 outline-none focus:ring-2 focus:ring-[#587795]"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Location *
                                        </label>
                                        <input
                                            required
                                            value={form.location}
                                            onChange={e => updateForm("location", e.target.value)}
                                            className="w-full border border-gray-300 rounded-lg p-3 outline-none focus:ring-2 focus:ring-[#587795]"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Category *
                                        </label>
                                        <select
                                            value={form.category}
                                            onChange={e => updateForm("category", e.target.value)}
                                            className="w-full border border-gray-300 rounded-lg p-3 outline-none focus:ring-2 focus:ring-[#587795]"
                                        >
                                            {CATEGORIES.map(category => (
                                                <option key={category} value={category}>
                                                    {category}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Event Date and Time *
                                        </label>
                                        <input
                                            type="datetime-local"
                                            required
                                            value={form.eventDate}
                                            onChange={e => updateForm("eventDate", e.target.value)}
                                            className="w-full border border-gray-300 rounded-lg p-3 outline-none focus:ring-2 focus:ring-[#587795]"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Total Seats *
                                        </label>
                                        <input
                                            type="number"
                                            min="1"
                                            required
                                            value={form.totalSeats}
                                            onChange={e => updateForm("totalSeats", e.target.value)}
                                            className="w-full border border-gray-300 rounded-lg p-3 outline-none focus:ring-2 focus:ring-[#587795]"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Organization *
                                        </label>
                                        <select
                                            required
                                            value={form.organization}
                                            onChange={e => updateForm("organization", e.target.value)}
                                            className="w-full border border-gray-300 rounded-lg p-3 outline-none focus:ring-2 focus:ring-[#587795]"
                                        >
                                            <option value="">Select organization</option>
                                            {organizations.map(org => (
                                                <option key={org._id} value={org._id}>
                                                    {org.orgName} {org.shortName} ({org.email})
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Image URL
                                        </label>
                                        <input
                                            value={form.image}
                                            onChange={e => updateForm("image", e.target.value)}
                                            placeholder="/assets/e2.webp or an image URL"
                                            className="w-full border border-gray-300 rounded-lg p-3 outline-none focus:ring-2 focus:ring-[#587795]"
                                        />
                                    </div>

                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Tags
                                        </label>
                                        <input
                                            value={form.tags}
                                            onChange={e => updateForm("tags", e.target.value)}
                                            placeholder="music, live, entertainment (separate with commas)"
                                            className="w-full border border-gray-300 rounded-lg p-3 outline-none focus:ring-2 focus:ring-[#587795]"
                                        />
                                    </div>

                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Description *
                                        </label>
                                        <textarea
                                            required
                                            rows={4}
                                            value={form.description}
                                            onChange={e => updateForm("description", e.target.value)}
                                            className="w-full border border-gray-300 rounded-lg p-3 outline-none focus:ring-2 focus:ring-[#587795] resize-y"
                                        />
                                    </div>
                                </div>
                            </section>

                            {/* Ticket types */}
                            <section className="border-t border-gray-200 pt-5">
                                <div className="flex items-center justify-between gap-3 mb-4">
                                    <div>
                                        <h3 className="font-semibold text-[#302447]">
                                            Ticket Types
                                        </h3>
                                        <p className="text-xs text-gray-500 mt-1">
                                            Set the price and available quantity for each type.
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={addTicketType}
                                        className="text-sm font-medium text-[#587795] hover:text-[#302447]"
                                    >
                                        <i className="fas fa-plus mr-1"></i>
                                        Add Type
                                    </button>
                                </div>

                                <div className="space-y-3">
                                    {form.ticketTypes.map((ticket, index) => (
                                        <div
                                            key={index}
                                            className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 bg-[#F5F5F2] rounded-xl"
                                        >
                                            <div>
                                                <label className="block text-xs text-gray-600 mb-1">
                                                    Ticket Type
                                                </label>
                                                <select
                                                    value={ticket.name}
                                                    onChange={e => updateTicketType(index, "name", e.target.value)}
                                                    className="w-full border border-gray-300 rounded-lg p-2.5 bg-white"
                                                >
                                                    {TICKET_TYPES.map(type => (
                                                        <option key={type} value={type}>
                                                            {type}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div>
                                                <label className="block text-xs text-gray-600 mb-1">
                                                    Price (৳)
                                                </label>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    required
                                                    value={ticket.price}
                                                    onChange={e => updateTicketType(index, "price", Number(e.target.value))}
                                                    className="w-full border border-gray-300 rounded-lg p-2.5"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-xs text-gray-600 mb-1">
                                                    Quantity
                                                </label>
                                                <input
                                                    type="number"
                                                    min="1"
                                                    required
                                                    value={ticket.quantity}
                                                    onChange={e => updateTicketType(index, "quantity", Number(e.target.value))}
                                                    className="w-full border border-gray-300 rounded-lg p-2.5"
                                                />
                                            </div>

                                            <div className="flex items-end">
                                                <button
                                                    type="button"
                                                    onClick={() => removeTicketType(index)}
                                                    className="w-full py-2.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                                                >
                                                    <i className="fas fa-trash mr-1"></i>
                                                    Remove
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 border-t border-gray-200 pt-5">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="px-5 py-3 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-6 py-3 rounded-lg bg-[#302447] text-white hover:bg-[#44345F] disabled:opacity-50"
                                >
                                    {saving ? (
                                        <>
                                            <i className="fas fa-spinner fa-spin mr-2"></i>
                                            Saving...
                                        </>
                                    ) : (
                                        modal === "add" ? "Create Event" : "Save Changes"
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* View event modal */}
            {modal === "view" && selectedEvent && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
                        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                            <h2 className="text-xl font-bold text-[#302447]">
                                Event Details
                            </h2>
                            <button onClick={closeModal} className="text-gray-400 hover:text-gray-700 text-xl">
                                <i className="fas fa-times"></i>
                            </button>
                        </div>

                        <div className="p-6 space-y-5">
                            <div>
                                <h3 className="text-2xl font-bold text-[#302447]">
                                    {selectedEvent.title}
                                </h3>
                                <p className="text-gray-500 mt-1">
                                    {selectedEvent.category}
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                <div>
                                    <p className="text-gray-500">Venue</p>
                                    <p className="font-medium text-gray-800">{selectedEvent.venue}</p>
                                </div>
                                <div>
                                    <p className="text-gray-500">Location</p>
                                    <p className="font-medium text-gray-800">{selectedEvent.location}</p>
                                </div>
                                <div>
                                    <p className="text-gray-500">Event Date</p>
                                    <p className="font-medium text-gray-800">{formatDate(selectedEvent.eventDate)}</p>
                                </div>
                                <div>
                                    <p className="text-gray-500">Occupied / Total Seats</p>
                                    <p className="font-medium text-gray-800">
                                        {activity.tickets} / {selectedEvent.totalSeats}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-gray-500">Organization</p>
                                    <p className="font-medium text-gray-800">
                                        {typeof selectedEvent.organization === "string"
                                            ? selectedEvent.organization
                                            : getOrganizationName(selectedEvent.organization)}
                                    </p>
                                </div>
                            </div>

                            <div>
                                <p className="text-gray-500 text-sm mb-1">Description</p>
                                <p className="text-gray-700 whitespace-pre-wrap">
                                    {selectedEvent.description}
                                </p>
                            </div>

                            <div>
                                <p className="text-gray-500 text-sm mb-2">Ticket Types</p>
                                <div className="space-y-2">
                                    {selectedEvent.ticketTypes?.map((ticket, index) => (
                                        <div key={index} className="flex justify-between bg-[#F5F5F2] p-3 rounded-lg text-sm">
                                            <span className="font-medium">{ticket.name}</span>
                                            <span>৳{ticket.price} · {ticket.quantity} available</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="border-t border-gray-200 pt-4">
                                <p className="font-semibold text-[#302447] mb-3">
                                    Related Activity
                                </p>
                                <div className="grid grid-cols-3 gap-3">
                                    <div className="bg-[#F5F5F2] rounded-lg p-3 text-center">
                                        <p className="text-xl font-bold text-[#302447]">{activity.tickets}</p>
                                        <p className="text-xs text-gray-500">Tickets</p>
                                    </div>
                                    <div className="bg-[#F5F5F2] rounded-lg p-3 text-center">
                                        <p className="text-xl font-bold text-[#302447]">{activity.payments}</p>
                                        <p className="text-xs text-gray-500">Payments</p>
                                    </div>
                                    <div className="bg-[#F5F5F2] rounded-lg p-3 text-center">
                                        <p className="text-xl font-bold text-[#302447]">{activity.feedback}</p>
                                        <p className="text-xs text-gray-500">Feedback</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="px-6 pb-6 flex justify-end">
                            <button
                                onClick={closeModal}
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

export default AdminEvents;