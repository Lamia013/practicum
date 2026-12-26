
import { useEffect, useState } from "react";
import AdminSidebar from "../../components/admin/AdminSidebar";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");

interface Feedback {
    _id: string;
    rating: number;
    comment: string;
    date?: string;
    user?: {
        _id?: string;
        firstName?: string;
        lastName?: string;
        email?: string;
        phoneNumbers?: string[];
    };
    event?: {
        _id?: string;
        title?: string;
        venue?: string;
        location?: string;
        eventDate?: string;
    };
    organization?: {
        _id?: string;
        firstName?: string;
        lastName?: string;
        email?: string;
    };
}

interface Pagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

function getToken() {
    return localStorage.getItem("adminToken");
}

function getErrorMessage(data: any) {
    return data?.message || "Something went wrong. Please try again.";
}

export default function AdminFeedback() {
    const [feedback, setFeedback] = useState<Feedback[]>([]);
    const [pagination, setPagination] = useState<Pagination>({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
    });

    const [search, setSearch] = useState("");
    const [rating, setRating] = useState("");
    const [selectedFeedback, setSelectedFeedback] = useState<Feedback | null>(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [deleting, setDeleting] = useState(false);

    const token = getToken();

    const handleUnauthorized = () => {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminUser");
        window.location.href = "/admin/login";
    };

    const fetchFeedback = async (page = 1) => {
        if (!token) {
            handleUnauthorized();
            return;
        }

        try {
            setLoading(true);
            setError("");
            setSuccess("");

            const params = new URLSearchParams({
                page: String(page),
                limit: "10",
            });

            if (search.trim()) {
                params.append("search", search.trim());
            }

            if (rating) {
                params.append("rating", rating);
            }

            const response = await fetch(
                `${API_URL}/api/admin/feedback?${params.toString()}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (response.status === 401 || response.status === 403) {
                handleUnauthorized();
                return;
            }

            if (!response.ok || !data.success) {
                throw new Error(getErrorMessage(data));
            }

            setFeedback(data.feedback || []);
            setPagination(
                data.pagination || {
                    page: 1,
                    limit: 10,
                    total: 0,
                    totalPages: 1,
                }
            );
        } catch (err: any) {
            setError(err.message || "Failed to load feedback.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchFeedback(1);
        }, 400);

        return () => clearTimeout(timer);
    }, [search, rating]);

    useEffect(() => {
        fetchFeedback(1);
    }, []);

    const viewFeedback = async (feedbackId: string) => {
        try {
            setError("");

            const response = await fetch(
                `${API_URL}/api/admin/feedback/${feedbackId}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (response.status === 401 || response.status === 403) {
                handleUnauthorized();
                return;
            }

            if (!response.ok || !data.success) {
                throw new Error(getErrorMessage(data));
            }

            setSelectedFeedback(data.feedback);
        } catch (err: any) {
            setError(err.message || "Could not load feedback details.");
        }
    };

    const deleteFeedback = async () => {
        if (!selectedFeedback) return;

        const confirmed = window.confirm(
            "Are you sure you want to delete this feedback? This action cannot be undone."
        );

        if (!confirmed) return;

        try {
            setDeleting(true);
            setError("");
            setSuccess("");

            const response = await fetch(
                `${API_URL}/api/admin/feedback/${selectedFeedback._id}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (response.status === 401 || response.status === 403) {
                handleUnauthorized();
                return;
            }

            if (!response.ok || !data.success) {
                throw new Error(getErrorMessage(data));
            }

            setSelectedFeedback(null);
            setSuccess("Feedback deleted successfully.");

            const nextPage =
                feedback.length === 1 && pagination.page > 1
                    ? pagination.page - 1
                    : pagination.page;

            await fetchFeedback(nextPage);
            setSuccess("Feedback deleted successfully.");
        } catch (err: any) {
            setError(err.message || "Failed to delete feedback.");
        } finally {
            setDeleting(false);
        }
    };

    const renderStars = (value: number) => (
        <span className="text-[#B18D58] tracking-wide">
            {"★".repeat(Math.max(0, Math.min(5, value)))}
            <span className="text-gray-300">
                {"★".repeat(5 - Math.max(0, Math.min(5, value)))}
            </span>
        </span>
    );

    const formatDate = (date?: string) => {
        if (!date) return "Not available";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) return "Not available";

        return parsedDate.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    const attendeeName = (item: Feedback) => {
        const first = item.user?.firstName || "";
        const last = item.user?.lastName || "";
        return `${first} ${last}`.trim() || "Unknown attendee";
    };

    return (
        <div className="flex min-h-screen w-full bg-[#F5F5F2] text-[#424B56]">
            <AdminSidebar />

            <main className="min-w-0 flex-1 p-5 md:p-8">
                <div className="mx-auto max-w-7xl">
                    <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div>
                            <p className="mb-2 text-sm font-medium uppercase tracking-[0.2em] text-[#B18D58]">
                                Administration
                            </p>
                            <h1 className="text-3xl font-semibold text-[#302447]">
                                Feedback Management
                            </h1>
                            <p className="mt-2 text-sm text-gray-500">
                                Review attendee feedback and manage submitted comments.
                            </p>
                        </div>

                        <div className="rounded-xl border border-[#E8E7E3] bg-white px-5 py-4 shadow-sm">
                            <p className="text-xs uppercase tracking-wider text-gray-500">
                                Total feedback
                            </p>
                            <p className="mt-1 text-2xl font-semibold text-[#302447]">
                                {pagination.total}
                            </p>
                        </div>
                    </div>

                    {error && (
                        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                            {success}
                        </div>
                    )}

                    <div className="mb-6 flex flex-col gap-3 rounded-xl border border-[#E8E7E3] bg-white p-4 shadow-sm md:flex-row">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search attendee, event, or comment..."
                            className="min-w-0 flex-1 rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#B18D58]"
                        />

                        <select
                            value={rating}
                            onChange={(e) => setRating(e.target.value)}
                            className="rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#B18D58]"
                        >
                            <option value="">All ratings</option>
                            <option value="5">5 stars</option>
                            <option value="4">4 stars</option>
                            <option value="3">3 stars</option>
                            <option value="2">2 stars</option>
                            <option value="1">1 star</option>
                        </select>

                        <button
                            onClick={() => {
                                setSearch("");
                                setRating("");
                            }}
                            className="rounded-lg border border-[#B18D58] px-5 py-3 text-sm font-medium text-[#8B6A3E] transition hover:bg-[#B18D58] hover:text-white"
                        >
                            Clear filters
                        </button>
                    </div>

                    <div className="overflow-hidden rounded-xl border border-[#E8E7E3] bg-white shadow-sm">
                        <div className="flex items-center justify-between border-b border-[#E8E7E3] px-5 py-4">
                            <h2 className="font-semibold text-[#302447]">
                                Submitted feedback
                            </h2>
                            <span className="text-xs text-gray-500">
                                {pagination.total} records
                            </span>
                        </div>

                        {loading ? (
                            <div className="py-16 text-center text-sm text-gray-500">
                                Loading feedback...
                            </div>
                        ) : feedback.length === 0 ? (
                            <div className="py-16 text-center">
                                <p className="font-medium text-[#302447]">
                                    No feedback found
                                </p>
                                <p className="mt-2 text-sm text-gray-500">
                                    Try changing your search or rating filter.
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[850px] text-left text-sm">
                                        <thead className="bg-[#F5F5F2] text-xs uppercase tracking-wider text-gray-500">
                                            <tr>
                                                <th className="px-5 py-4">Attendee</th>
                                                <th className="px-5 py-4">Event</th>
                                                <th className="px-5 py-4">Rating</th>
                                                <th className="px-5 py-4">Comment</th>
                                                <th className="px-5 py-4">Date</th>
                                                <th className="px-5 py-4 text-right">Action</th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-gray-100">
                                            {feedback.map((item) => (
                                                <tr
                                                    key={item._id}
                                                    className="transition hover:bg-[#FAFAF8]"
                                                >
                                                    <td className="px-5 py-4">
                                                        <p className="font-medium text-[#302447]">
                                                            {attendeeName(item)}
                                                        </p>
                                                        <p className="mt-1 text-xs text-gray-500">
                                                            {item.user?.email || "No email"}
                                                        </p>
                                                    </td>

                                                    <td className="px-5 py-4">
                                                        <p className="font-medium text-[#424B56]">
                                                            {item.event?.title || "Unknown event"}
                                                        </p>
                                                        <p className="mt-1 text-xs text-gray-500">
                                                            {item.event?.venue || "No venue"}
                                                        </p>
                                                    </td>

                                                    <td className="whitespace-nowrap px-5 py-4">
                                                        {renderStars(item.rating)}
                                                        <p className="mt-1 text-xs text-gray-500">
                                                            {item.rating}/5
                                                        </p>
                                                    </td>

                                                    <td className="max-w-[230px] px-5 py-4">
                                                        <p className="line-clamp-2 text-gray-600">
                                                            {item.comment || "No comment"}
                                                        </p>
                                                    </td>

                                                    <td className="whitespace-nowrap px-5 py-4 text-gray-500">
                                                        {formatDate(item.date)}
                                                    </td>

                                                    <td className="px-5 py-4 text-right">
                                                        <button
                                                            onClick={() => viewFeedback(item._id)}
                                                            className="rounded-lg border border-[#B18D58] px-4 py-2 text-xs font-medium text-[#8B6A3E] transition hover:bg-[#B18D58] hover:text-white"
                                                        >
                                                            View
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="flex flex-col items-center justify-between gap-3 border-t border-[#E8E7E3] px-5 py-4 sm:flex-row">
                                    <p className="text-xs text-gray-500">
                                        Page {pagination.page} of {Math.max(1, pagination.totalPages)}
                                    </p>

                                    <div className="flex gap-2">
                                        <button
                                            disabled={pagination.page <= 1}
                                            onClick={() => fetchFeedback(pagination.page - 1)}
                                            className="rounded-lg border border-gray-200 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            Previous
                                        </button>

                                        <button
                                            disabled={pagination.page >= pagination.totalPages}
                                            onClick={() => fetchFeedback(pagination.page + 1)}
                                            className="rounded-lg border border-gray-200 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            Next
                                        </button>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </main>

            {selectedFeedback && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            setSelectedFeedback(null);
                        }
                    }}
                >
                    <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
                        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
                            <div>
                                <p className="text-xs font-medium uppercase tracking-widest text-[#B18D58]">
                                    Feedback details
                                </p>
                                <h2 className="mt-1 text-xl font-semibold text-[#302447]">
                                    Attendee review
                                </h2>
                            </div>

                            <button
                                onClick={() => setSelectedFeedback(null)}
                                className="text-2xl text-gray-400 transition hover:text-gray-700"
                                aria-label="Close"
                            >
                                ×
                            </button>
                        </div>

                        <div className="space-y-5 p-6">
                            <div className="rounded-xl bg-[#F5F5F2] p-4">
                                <p className="text-xs uppercase tracking-wider text-gray-500">
                                    Rating
                                </p>
                                <div className="mt-2 text-xl">
                                    {renderStars(selectedFeedback.rating)}
                                    <span className="ml-2 text-sm text-gray-600">
                                        {selectedFeedback.rating}/5
                                    </span>
                                </div>
                            </div>

                            <div>
                                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                    Attendee
                                </p>
                                <p className="font-medium text-[#302447]">
                                    {attendeeName(selectedFeedback)}
                                </p>
                                <p className="mt-1 text-sm text-gray-500">
                                    {selectedFeedback.user?.email || "No email"}
                                </p>
                                <p className="mt-1 text-sm text-gray-500">
                                    {selectedFeedback.user?.phoneNumbers?.join(", ") || "No phone number"}
                                </p>
                            </div>

                            <div>
                                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                    Event
                                </p>
                                <p className="font-medium text-[#302447]">
                                    {selectedFeedback.event?.title || "Unknown event"}
                                </p>
                                <p className="mt-1 text-sm text-gray-500">
                                    {selectedFeedback.event?.venue || "No venue"}
                                    {selectedFeedback.event?.location
                                        ? `, ${selectedFeedback.event.location}`
                                        : ""}
                                </p>
                            </div>

                            <div>
                                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                    Organization
                                </p>
                                <p className="text-sm text-[#424B56]">
                                    {selectedFeedback.organization
                                        ? `${selectedFeedback.organization.firstName || ""} ${selectedFeedback.organization.lastName || ""}`.trim()
                                        : "Not available"}
                                </p>
                                {selectedFeedback.organization?.email && (
                                    <p className="mt-1 text-sm text-gray-500">
                                        {selectedFeedback.organization.email}
                                    </p>
                                )}
                            </div>

                            <div>
                                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                    Comment
                                </p>
                                <div className="whitespace-pre-wrap rounded-xl border border-gray-200 bg-white p-4 text-sm leading-7 text-gray-700">
                                    {selectedFeedback.comment || "No comment provided."}
                                </div>
                            </div>

                            <p className="text-xs text-gray-400">
                                Submitted: {formatDate(selectedFeedback.date)}
                            </p>
                        </div>

                        <div className="flex flex-col-reverse justify-between gap-3 border-t border-gray-100 px-6 py-5 sm:flex-row">
                            <button
                                onClick={() => setSelectedFeedback(null)}
                                className="rounded-lg border border-gray-200 px-5 py-3 text-sm font-medium text-gray-600 transition hover:bg-gray-50"
                            >
                                Close
                            </button>

                            <button
                                onClick={deleteFeedback}
                                disabled={deleting}
                                className="rounded-lg bg-red-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {deleting ? "Deleting..." : "Delete feedback"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
