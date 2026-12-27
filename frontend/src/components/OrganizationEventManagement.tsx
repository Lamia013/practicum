
import { useCallback, useEffect, useState, type FormEvent } from "react";

const API_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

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
] as const;

const TICKET_TYPES = [
    "Early Bird",
    "Regular",
    "Premium"
] as const;

type TicketTypeName = typeof TICKET_TYPES[number];

interface EventTicketType {
    name: TicketTypeName;
    price: number;
    quantity: number;
}

interface OrganizationEvent {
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
    ticketTypes: EventTicketType[];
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
    ticketTypes: EventTicketType[];
}

const emptyForm: EventForm = {
    title: "",
    venue: "",
    location: "",
    category: "Technology",
    tags: "",
    description: "",
    image: "/assets/e2.webp",
    eventDate: "",
    totalSeats: "100",
    ticketTypes: [
        {
            name: "Regular",
            price: 300,
            quantity: 100
        }
    ]
};

const formatDate = (date: string) => {
    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
        return "Date unavailable";
    }

    return parsed.toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
};

// Convert a server date into the format required by datetime-local.
const toDateTimeLocal = (date: string) => {
    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
        return "";
    }

    const offset = parsed.getTimezoneOffset() * 60000;

    return new Date(parsed.getTime() - offset)
        .toISOString()
        .slice(0, 16);
};
// Get the current local date and time for datetime-local.
const getCurrentDateTimeLocal = () => {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;

    return new Date(now.getTime() - offset)
        .toISOString()
        .slice(0, 16);
};
function OrganizationEventManagement() {
    const [events, setEvents] = useState<OrganizationEvent[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingEventId, setEditingEventId] = useState<string | null>(null);
    const [form, setForm] = useState<EventForm>(emptyForm);

    const getToken = () => localStorage.getItem("orgToken");

    const handleUnauthorized = () => {
        localStorage.removeItem("orgToken");
        localStorage.removeItem("orgUser");
        window.dispatchEvent(new Event("authChanged"));
        window.location.href = "/authentication";
    };

    const fetchEvents = useCallback(async () => {
        const token = getToken();

        if (!token) {
            handleUnauthorized();
            return;
        }

        setLoading(true);
        setError("");

        try {
            const response = await fetch(
                `${API_URL}/api/organization/events?limit=50`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (response.status === 401 || response.status === 403) {
                handleUnauthorized();
                return;
            }

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to load your events.");
            }

            setEvents(data.events || []);

        } catch (err) {
            console.error("Organization events error:", err);

            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load events."
            );

        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchEvents();
    }, [fetchEvents]);

    const openAddModal = () => {
        setEditingEventId(null);
        setForm({
            ...emptyForm,
            ticketTypes: emptyForm.ticketTypes.map((ticket) => ({ ...ticket }))
        });
        setError("");
        setSuccess("");
        setModalOpen(true);
    };

    const openEditModal = async (eventId: string) => {
        const token = getToken();

        if (!token) {
            handleUnauthorized();
            return;
        }

        setError("");
        setSuccess("");

        try {
            const response = await fetch(
                `${API_URL}/api/organization/events/${eventId}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (response.status === 401 || response.status === 403) {
                handleUnauthorized();
                return;
            }

            const data = await response.json();

            if (!response.ok || !data.success || !data.event) {
                throw new Error(data.message || "Unable to load event details.");
            }

            const event: OrganizationEvent = data.event;

            setEditingEventId(event._id);

            setForm({
                title: event.title || "",
                venue: event.venue || "",
                location: event.location || "",
                category: event.category || "Other",
                tags: Array.isArray(event.tags)
                    ? event.tags.join(", ")
                    : "",
                description: event.description || "",
                image: event.image || "/assets/e2.webp",
                eventDate: toDateTimeLocal(event.eventDate),
                totalSeats: String(event.totalSeats ?? 100),
                ticketTypes: (event.ticketTypes || []).map((ticket) => ({
                    name: ticket.name,
                    price: ticket.price,
                    quantity: ticket.quantity
                }))
            });

            setModalOpen(true);

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load event details."
            );
        }
    };

    const updateField = (
        field: keyof Omit<EventForm, "ticketTypes">,
        value: string
    ) => {
        setForm((previous) => ({
            ...previous,
            [field]: value
        }));
    };

    const updateTicket = (
        index: number,
        field: keyof EventTicketType,
        value: string
    ) => {
        setForm((previous) => ({
            ...previous,
            ticketTypes: previous.ticketTypes.map((ticket, ticketIndex) => {
                if (ticketIndex !== index) {
                    return ticket;
                }

                if (field === "name") {
                    return {
                        ...ticket,
                        name: value as TicketTypeName
                    };
                }

                return {
                    ...ticket,
                    [field]: value === "" ? 0 : Number(value)
                };
            })
        }));
    };

    const addTicketType = () => {
        const availableType = TICKET_TYPES.find(
            (type) => !form.ticketTypes.some((ticket) => ticket.name === type)
        );

        if (!availableType) {
            setError("All ticket types have already been added.");
            return;
        }

        setError("");

        setForm((previous) => ({
            ...previous,
            ticketTypes: [
                ...previous.ticketTypes,
                {
                    name: availableType,
                    price: 300,
                    quantity: 50
                }
            ]
        }));
    };

    const removeTicketType = (index: number) => {
        if (form.ticketTypes.length <= 1) {
            setError("At least one ticket type is required.");
            return;
        }

        setError("");

        setForm((previous) => ({
            ...previous,
            ticketTypes: previous.ticketTypes.filter(
                (_, ticketIndex) => ticketIndex !== index
            )
        }));
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const token = getToken();

        if (!token) {
            handleUnauthorized();
            return;
        }

        setError("");
        setSuccess("");

        if (!form.eventDate) {
            setError("Please select the event date and time.");
            return;
        }
        const selectedDate = new Date(form.eventDate);

        if (Number.isNaN(selectedDate.getTime())) {
            setError("Please enter a valid event date and time.");
            return;
        }

        if (selectedDate.getTime() <= Date.now()) {
            setError("Event date and time must be in the future. Past dates and times are not allowed.");
            return;
        }
        if (form.ticketTypes.length === 0) {
            setError("At least one ticket type is required.");
            return;
        }

        const payload = {
            title: form.title.trim(),
            venue: form.venue.trim(),
            location: form.location.trim(),
            category: form.category,
            tags: form.tags
                .split(",")
                .map((tag) => tag.trim())
                .filter(Boolean),
            description: form.description.trim(),
            image: form.image.trim() || "/assets/e2.webp",
            eventDate: new Date(form.eventDate).toISOString(),
            totalSeats: Number(form.totalSeats),
            ticketTypes: form.ticketTypes.map((ticket) => ({
                name: ticket.name,
                price: Number(ticket.price),
                quantity: Number(ticket.quantity)
            }))
        };

        setSaving(true);

        try {
            const isEditing = Boolean(editingEventId);

            const response = await fetch(
                isEditing
                    ? `${API_URL}/api/organization/events/${editingEventId}`
                    : `${API_URL}/api/organization/events`,
                {
                    method: isEditing ? "PATCH" : "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(payload)
                }
            );

            if (response.status === 401 || response.status === 403) {
                handleUnauthorized();
                return;
            }

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to save event.");
            }

            setModalOpen(false);
            setEditingEventId(null);
            setForm(emptyForm);

            setSuccess(
                isEditing
                    ? "Event updated successfully."
                    : "Event created successfully."
            );

            await fetchEvents();

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to save event."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (event: OrganizationEvent) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${event.title}"?`
        );

        if (!confirmed) {
            return;
        }

        const token = getToken();

        if (!token) {
            handleUnauthorized();
            return;
        }

        setDeletingId(event._id);
        setError("");
        setSuccess("");

        try {
            const response = await fetch(
                `${API_URL}/api/organization/events/${event._id}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (response.status === 401 || response.status === 403) {
                handleUnauthorized();
                return;
            }

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to delete event.");
            }

            setSuccess("Event deleted successfully.");
            await fetchEvents();

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to delete event."
            );
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <section
            id="events"
            className="bg-white border border-[#E8E7E3] rounded-2xl p-6 shadow-sm mb-9"
        >
            <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
                <div>
                    <h3 className="text-lg font-semibold text-[#302447]">
                        My Events
                    </h3>

                    <p className="text-sm text-[#81788e] mt-1">
                        Create and manage your organization's events.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={openAddModal}
                    className="px-5 py-3 rounded-lg bg-[#302447] text-white text-sm font-semibold hover:bg-[#587795] transition"
                >
                    <i className="fa-solid fa-plus mr-2" />
                    Add Event
                </button>
            </div>

            {error && !modalOpen && (
                <div className="mb-5 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                    {error}
                </div>
            )}

            {success && (
                <div className="mb-5 p-3 rounded-lg bg-green-50 border border-green-200 text-sm text-green-700">
                    {success}
                </div>
            )}

            {loading ? (
                <div className="py-12 text-center">
                    <div className="w-9 h-9 border-4 border-[#E8E7E3] border-t-[#587795] rounded-full animate-spin mx-auto" />
                    <p className="text-sm text-[#81788e] mt-4">
                        Loading your events...
                    </p>
                </div>
            ) : events.length === 0 ? (
                <div className="py-12 text-center">
                    <i className="fa-solid fa-calendar-plus text-3xl text-[#B18D58]" />
                    <p className="text-sm text-[#81788e] mt-3">
                        You have not created any events yet.
                    </p>
                    <button
                        type="button"
                        onClick={openAddModal}
                        className="mt-4 text-sm font-semibold text-[#587795] hover:text-[#B18D58]"
                    >
                        Create your first event
                    </button>
                </div>
            ) : (
                <>
                    <div className="flex justify-end mb-4">
                        <span className="text-xs text-[#587795] bg-[#F5F5F2] px-3 py-2 rounded-full">
                            {events.length} Events
                        </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                        {events.map((event) => (
                            <div
                                key={event._id}
                                className="border border-[#E8E7E3] rounded-xl overflow-hidden hover:shadow-md transition"
                            >
                                {event.image ? (
                                    <img
                                        src={event.image}
                                        alt={event.title}
                                        className="w-full h-40 object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-40 bg-[#F5F5F2] flex items-center justify-center">
                                        <i className="fa-solid fa-calendar-days text-3xl text-[#587795]" />
                                    </div>
                                )}

                                <div className="p-4">
                                    <div className="flex justify-between items-start gap-3">
                                        <h4 className="font-semibold text-[#302447] line-clamp-2">
                                            {event.title}
                                        </h4>

                                        <span className="text-[10px] px-2 py-1 rounded-full bg-[#F5F5F2] text-[#587795] shrink-0">
                                            {event.category}
                                        </span>
                                    </div>

                                    <p className="text-xs text-[#81788e] mt-3">
                                        <i className="fa-regular fa-calendar mr-2 text-[#587795]" />
                                        {formatDate(event.eventDate)}
                                    </p>

                                    <p className="text-xs text-[#81788e] mt-2">
                                        <i className="fa-solid fa-location-dot mr-2 text-[#587795]" />
                                        {event.venue || event.location}
                                    </p>

                                    <p className="text-xs text-[#81788e] mt-2">
                                        <i className="fa-solid fa-chair mr-2 text-[#587795]" />
                                        {event.totalSeats} total seats
                                    </p>

                                    <p className="text-xs text-[#81788e] mt-2">
                                        <i className="fa-solid fa-ticket mr-2 text-[#587795]" />
                                        {event.ticketTypes?.length || 0} ticket types
                                    </p>

                                    <div className="flex gap-2 mt-5 pt-4 border-t border-[#E8E7E3]">
                                        <button
                                            type="button"
                                            onClick={() => openEditModal(event._id)}
                                            className="flex-1 py-2 rounded-lg bg-[#587795] text-white text-xs font-semibold hover:bg-[#302447] transition"
                                        >
                                            <i className="fa-solid fa-pen-to-square mr-2" />
                                            Edit
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleDelete(event)}
                                            disabled={deletingId === event._id}
                                            className="flex-1 py-2 rounded-lg border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50 transition disabled:opacity-50"
                                        >
                                            {deletingId === event._id ? (
                                                "Deleting..."
                                            ) : (
                                                <>
                                                    <i className="fa-solid fa-trash mr-2" />
                                                    Delete
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}

            {modalOpen && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[92vh] overflow-y-auto">
                        <div className="sticky top-0 bg-white z-10 px-6 py-5 border-b border-[#E8E7E3] flex justify-between items-center">
                            <div>
                                <h3 className="text-xl font-bold text-[#302447]">
                                    {editingEventId ? "Edit Event" : "Add New Event"}
                                </h3>
                                <p className="text-xs text-[#81788e] mt-1">
                                    Enter the event details below.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="w-9 h-9 rounded-full hover:bg-[#F5F5F2] text-[#81788e]"
                                aria-label="Close"
                            >
                                <i className="fa-solid fa-xmark" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-5">
                            {error && (
                                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                                    {error}
                                </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-[#424B56] mb-2">
                                        Event Title *
                                    </label>
                                    <input
                                        required
                                        value={form.title}
                                        onChange={(e) => updateField("title", e.target.value)}
                                        className="w-full border border-[#E8E7E3] rounded-lg px-3 py-3 text-sm outline-none focus:border-[#587795]"
                                        placeholder="Enter event title"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-[#424B56] mb-2">
                                        Category *
                                    </label>
                                    <select
                                        required
                                        value={form.category}
                                        onChange={(e) => updateField("category", e.target.value)}
                                        className="w-full border border-[#E8E7E3] rounded-lg px-3 py-3 text-sm outline-none focus:border-[#587795]"
                                    >
                                        {CATEGORIES.map((category) => (
                                            <option key={category} value={category}>
                                                {category}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-[#424B56] mb-2">
                                        Venue *
                                    </label>
                                    <input
                                        required
                                        value={form.venue}
                                        onChange={(e) => updateField("venue", e.target.value)}
                                        className="w-full border border-[#E8E7E3] rounded-lg px-3 py-3 text-sm outline-none focus:border-[#587795]"
                                        placeholder="Enter venue"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-[#424B56] mb-2">
                                        Location *
                                    </label>
                                    <input
                                        required
                                        value={form.location}
                                        onChange={(e) => updateField("location", e.target.value)}
                                        className="w-full border border-[#E8E7E3] rounded-lg px-3 py-3 text-sm outline-none focus:border-[#587795]"
                                        placeholder="Enter location"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-[#424B56] mb-2">
                                        Event Date and Time *
                                    </label>
                                    <input
                                        required
                                        type="datetime-local"
                                        min={getCurrentDateTimeLocal()}
                                        value={form.eventDate}
                                        onChange={(e) => updateField("eventDate", e.target.value)}
                                        className="w-full border border-[#E8E7E3] rounded-lg px-3 py-3 text-sm outline-none focus:border-[#587795]"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-[#424B56] mb-2">
                                        Total Seats *
                                    </label>
                                    <input
                                        required
                                        type="number"
                                        min="1"
                                        value={form.totalSeats}
                                        onChange={(e) => updateField("totalSeats", e.target.value)}
                                        className="w-full border border-[#E8E7E3] rounded-lg px-3 py-3 text-sm outline-none focus:border-[#587795]"
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-[#424B56] mb-2">
                                        Event Image URL
                                    </label>
                                    <input
                                        value={form.image}
                                        onChange={(e) => updateField("image", e.target.value)}
                                        className="w-full border border-[#E8E7E3] rounded-lg px-3 py-3 text-sm outline-none focus:border-[#587795]"
                                        placeholder="/assets/event-image.webp or image URL"
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-[#424B56] mb-2">
                                        Tags
                                    </label>
                                    <input
                                        value={form.tags}
                                        onChange={(e) => updateField("tags", e.target.value)}
                                        className="w-full border border-[#E8E7E3] rounded-lg px-3 py-3 text-sm outline-none focus:border-[#587795]"
                                        placeholder="Technology, Workshop, Conference"
                                    />
                                    <p className="text-xs text-[#999] mt-1">
                                        Separate tags with commas.
                                    </p>
                                </div>

                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-[#424B56] mb-2">
                                        Description *
                                    </label>
                                    <textarea
                                        required
                                        rows={4}
                                        value={form.description}
                                        onChange={(e) => updateField("description", e.target.value)}
                                        className="w-full border border-[#E8E7E3] rounded-lg px-3 py-3 text-sm outline-none focus:border-[#587795] resize-y"
                                        placeholder="Describe your event..."
                                    />
                                </div>
                            </div>

                            <div className="border-t border-[#E8E7E3] pt-5">
                                <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
                                    <div>
                                        <h4 className="font-semibold text-[#302447]">
                                            Ticket Types
                                        </h4>
                                        <p className="text-xs text-[#81788e] mt-1">
                                            Set the price and available quantity for each type.
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={addTicketType}
                                        disabled={form.ticketTypes.length >= TICKET_TYPES.length}
                                        className="text-sm font-semibold text-[#587795] hover:text-[#B18D58] disabled:opacity-40"
                                    >
                                        <i className="fa-solid fa-plus mr-1" />
                                        Add Ticket Type
                                    </button>
                                </div>

                                <div className="space-y-3">
                                    {form.ticketTypes.map((ticket, index) => (
                                        <div
                                            key={`${ticket.name}-${index}`}
                                            className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_1fr_auto] gap-3 items-end border border-[#E8E7E3] rounded-lg p-4"
                                        >
                                            <div>
                                                <label className="block text-xs text-[#81788e] mb-2">
                                                    Ticket Type
                                                </label>
                                                <select
                                                    value={ticket.name}
                                                    onChange={(e) => updateTicket(index, "name", e.target.value)}
                                                    className="w-full border border-[#E8E7E3] rounded-lg px-3 py-2.5 text-sm"
                                                >
                                                    {TICKET_TYPES.map((type) => (
                                                        <option
                                                            key={type}
                                                            value={type}
                                                            disabled={form.ticketTypes.some(
                                                                (other, otherIndex) =>
                                                                    other.name === type && otherIndex !== index
                                                            )}
                                                        >
                                                            {type}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div>
                                                <label className="block text-xs text-[#81788e] mb-2">
                                                    Price (৳)
                                                </label>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="0.01"
                                                    required
                                                    value={ticket.price}
                                                    onChange={(e) => updateTicket(index, "price", e.target.value)}
                                                    className="w-full border border-[#E8E7E3] rounded-lg px-3 py-2.5 text-sm"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-xs text-[#81788e] mb-2">
                                                    Quantity
                                                </label>
                                                <input
                                                    type="number"
                                                    min="1"
                                                    required
                                                    value={ticket.quantity}
                                                    onChange={(e) => updateTicket(index, "quantity", e.target.value)}
                                                    className="w-full border border-[#E8E7E3] rounded-lg px-3 py-2.5 text-sm"
                                                />
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => removeTicketType(index)}
                                                disabled={form.ticketTypes.length <= 1}
                                                className="h-10 w-10 rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-30"
                                                title="Remove ticket type"
                                            >
                                                <i className="fa-solid fa-trash" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="flex flex-wrap justify-end gap-3 border-t border-[#E8E7E3] pt-5">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    disabled={saving}
                                    className="px-5 py-3 rounded-lg border border-[#E8E7E3] text-sm text-[#424B56] hover:bg-[#F5F5F2]"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-6 py-3 rounded-lg bg-[#302447] text-white text-sm font-semibold hover:bg-[#587795] transition disabled:opacity-60"
                                >
                                    {saving ? (
                                        <>
                                            <i className="fa-solid fa-spinner fa-spin mr-2" />
                                            Saving...
                                        </>
                                    ) : (
                                        editingEventId ? "Save Changes" : "Create Event"
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </section>
    );
}

export default OrganizationEventManagement;
