
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import AdminSidebar from "../../components/admin/AdminSidebar";
import AdminStatCard from "../../components/admin/AdminStatCard";

const API_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

interface Statistics {
    totalUsers: number;
    totalOrganizations: number;
    totalEvents: number;
    totalTickets: number;
    totalFeedback: number;
    totalRevenue: number;
    successfulPayments: number;
}

interface Payment {
    _id: string;
    user?: {
        firstName: string;
        lastName: string;
        email: string;
    };
    event?: {
        title: string;
    };
    amount: number;
    method: string;
    status: string;
    date: string;
}

interface UpcomingEvent {
    _id: string;
    title: string;
    venue: string;
    location: string;
    category: string;
    eventDate: string;
    organization?: {
        firstName: string;
        lastName: string;
    };
}

interface DashboardData {
    success: boolean;
    statistics: Statistics;
    recentPayments: Payment[];
    upcomingEvents: UpcomingEvent[];
}

function AdminDashboard() {
    const navigate = useNavigate();

    const [data, setData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const adminUser = JSON.parse(
        localStorage.getItem("adminUser") || "{}"
    );

    useEffect(() => {
        const fetchDashboard = async () => {
            const token = localStorage.getItem("adminToken");

            if (!token) {
                navigate("/admin/login", { replace: true });
                return;
            }

            try {
                const response = await fetch(
                    `${API_URL}/api/admin/dashboard`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                const result = await response.json();

                if (response.status === 401 || response.status === 403) {
                    localStorage.removeItem("adminToken");
                    localStorage.removeItem("adminUser");
                    navigate("/admin/login", { replace: true });
                    return;
                }

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message || "Could not load dashboard."
                    );
                }

                setData(result);

            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Something went wrong."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchDashboard();
    }, [navigate]);

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("en-BD", {
            style: "currency",
            currency: "BDT",
            maximumFractionDigits: 0
        }).format(amount);
    };

    const formatDate = (date: string) => {
        return new Date(date).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    const stats = data?.statistics;

    const cards = [
        {
            title: "Total Users",
            value: stats?.totalUsers ?? 0,
            icon: "fa-users",
            color: "bg-blue-50 text-blue-600",
            description: "Registered attendees"
        },
        {
            title: "Organizations",
            value: stats?.totalOrganizations ?? 0,
            icon: "fa-building",
            color: "bg-purple-50 text-purple-600",
            description: "Registered organizers"
        },
        {
            title: "Total Events",
            value: stats?.totalEvents ?? 0,
            icon: "fa-calendar-days",
            color: "bg-amber-50 text-amber-600",
            description: "Events on the platform"
        },
        {
            title: "Total Tickets",
            value: stats?.totalTickets ?? 0,
            icon: "fa-ticket",
            color: "bg-green-50 text-green-600",
            description: "All ticket records"
        },
        {
            title: "Successful Payments",
            value: stats?.successfulPayments ?? 0,
            icon: "fa-circle-check",
            color: "bg-emerald-50 text-emerald-600",
            description: "Completed transactions"
        },
        {
            title: "Total Revenue",
            value: formatCurrency(stats?.totalRevenue ?? 0),
            icon: "fa-wallet",
            color: "bg-yellow-50 text-yellow-700",
            description: "From successful payments"
        },
        {
            title: "Feedback",
            value: stats?.totalFeedback ?? 0,
            icon: "fa-comments",
            color: "bg-pink-50 text-pink-600",
            description: "Submitted reviews"
        }
    ];

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#E8E7E3]">
                <div className="text-center">
                    <i className="fa-solid fa-spinner fa-spin text-3xl text-[#587795]" />
                    <p className="mt-4 text-gray-600">Loading dashboard...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex bg-[#F5F5F2]">

            <AdminSidebar />

            <main className="flex-1 min-w-0">

                {/* Top Navbar */}
                <header className="bg-white border-b border-gray-200 px-5 md:px-8 py-5 flex items-center justify-between">
                    <div>
                        <h2 className="text-xl md:text-2xl font-bold text-[#302447]">
                            Dashboard Overview
                        </h2>
                        <p className="text-sm text-gray-500 mt-1">
                            Monitor your event management platform.
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#302447] text-white flex items-center justify-center font-semibold">
                            {adminUser.firstName?.charAt(0) || "A"}
                        </div>

                        <div className="hidden sm:block">
                            <p className="text-sm font-semibold text-[#302447]">
                                {adminUser.firstName || "Administrator"}
                            </p>
                            <p className="text-xs text-gray-500">
                                System Administrator
                            </p>
                        </div>
                    </div>
                </header>

                <div className="p-5 md:p-8">

                    {error && (
                        <div className="bg-red-50 text-red-700 border border-red-200 rounded-lg p-4 mb-6">
                            {error}
                        </div>
                    )}

                    {/* Welcome */}
                    <div className="mb-7">
                        <p className="text-gray-500 text-sm">
                            Welcome back,
                        </p>
                        <h1 className="text-2xl font-bold text-[#302447] mt-1">
                            {adminUser.firstName || "Administrator"}!
                        </h1>
                    </div>

                    {/* Statistics */}
                    <section>
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-semibold text-[#302447] text-lg">
                                Platform Statistics
                            </h3>

                            <button
                                onClick={() => window.location.reload()}
                                className="text-sm text-[#587795] hover:text-[#302447]"
                            >
                                <i className="fa-solid fa-rotate-right mr-2" />
                                Refresh
                            </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                            {cards.map((card) => (
                                <AdminStatCard
                                    key={card.title}
                                    {...card}
                                />
                            ))}
                        </div>
                    </section>

                    {/* Revenue Overview */}
                    <section className="mt-8 bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                        <div className="flex items-center justify-between mb-5">
                            <div>
                                <h3 className="font-semibold text-[#302447] text-lg">
                                    Revenue Overview
                                </h3>
                                <p className="text-sm text-gray-500 mt-1">
                                    Total revenue from successful payments
                                </p>
                            </div>

                            <span className="text-xs bg-green-50 text-green-700 px-3 py-2 rounded-full">
                                Successful payments only
                            </span>
                        </div>

                        <div className="flex items-end justify-between gap-3 h-36 border-b border-gray-200 pb-2">
                            {[20, 35, 28, 55, 42, 70, 60, 85, 75, 100, 90, 100].map(
                                (height, index) => (
                                    <div
                                        key={index}
                                        className="flex-1 h-full flex items-end"
                                    >
                                        <div
                                            className="w-full rounded-t-md bg-[#587795] opacity-80"
                                            style={{ height: `${height}%` }}
                                        />
                                    </div>
                                )
                            )}
                        </div>

                        <p className="text-xs text-gray-400 mt-3">
                            This is a visual placeholder, not historical monthly revenue data.
                        </p>

                        <div className="mt-5">
                            <p className="text-sm text-gray-500">
                                Recorded revenue
                            </p>
                            <p className="text-2xl font-bold text-[#302447] mt-1">
                                {formatCurrency(stats?.totalRevenue ?? 0)}
                            </p>
                        </div>
                    </section>

                    {/* Recent Payments */}
                    <section className="mt-8 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                        <div className="p-6 border-b border-gray-100">
                            <h3 className="text-lg font-semibold text-[#302447]">
                                Recent Payments
                            </h3>
                            <p className="text-sm text-gray-500 mt-1">
                                Latest transactions across the platform
                            </p>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-gray-50 text-gray-500">
                                    <tr>
                                        <th className="px-6 py-4">Customer</th>
                                        <th className="px-6 py-4">Event</th>
                                        <th className="px-6 py-4">Amount</th>
                                        <th className="px-6 py-4">Method</th>
                                        <th className="px-6 py-4">Date</th>
                                        <th className="px-6 py-4">Status</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-gray-100">
                                    {data?.recentPayments.map((payment) => (
                                        <tr key={payment._id} className="hover:bg-gray-50">
                                            <td className="px-6 py-4">
                                                <p className="font-medium text-[#302447]">
                                                    {payment.user
                                                        ? `${payment.user.firstName} ${payment.user.lastName}`
                                                        : "Unknown user"}
                                                </p>
                                                <p className="text-xs text-gray-400">
                                                    {payment.user?.email || ""}
                                                </p>
                                            </td>

                                            <td className="px-6 py-4 text-gray-600">
                                                {payment.event?.title || "Event unavailable"}
                                            </td>

                                            <td className="px-6 py-4 font-semibold text-[#302447]">
                                                {formatCurrency(payment.amount)}
                                            </td>

                                            <td className="px-6 py-4 text-gray-500">
                                                {payment.method}
                                            </td>

                                            <td className="px-6 py-4 text-gray-500 whitespace-nowrap">
                                                {formatDate(payment.date)}
                                            </td>

                                            <td className="px-6 py-4">
                                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                                    payment.status === "SUCCESS"
                                                        ? "bg-green-100 text-green-700"
                                                        : payment.status === "FAILED"
                                                        ? "bg-red-100 text-red-700"
                                                        : payment.status === "REVIEW"
                                                        ? "bg-amber-100 text-amber-700"
                                                        : "bg-gray-100 text-gray-600"
                                                }`}>
                                                    {payment.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}

                                    {data?.recentPayments.length === 0 && (
                                        <tr>
                                            <td colSpan={6} className="text-center py-8 text-gray-400">
                                                No payments found.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {/* Upcoming Events */}
                    <section className="mt-8 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                        <div className="p-6 border-b border-gray-100">
                            <h3 className="text-lg font-semibold text-[#302447]">
                                Upcoming Events
                            </h3>
                            <p className="text-sm text-gray-500 mt-1">
                                Next scheduled events
                            </p>
                        </div>

                        <div className="divide-y divide-gray-100">
                            {data?.upcomingEvents.map((event) => (
                                <div
                                    key={event._id}
                                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50"
                                >
                                    <div>
                                        <h4 className="font-semibold text-[#302447]">
                                            {event.title}
                                        </h4>

                                        <p className="text-sm text-gray-500 mt-1">
                                            <i className="fa-solid fa-location-dot mr-2 text-[#B18D58]" />
                                            {event.venue}, {event.location}
                                        </p>

                                        <p className="text-xs text-gray-400 mt-2">
                                            Organized by: {event.organization
                                                ? `${event.organization.firstName} ${event.organization.lastName}`
                                                : "Unknown"}
                                        </p>
                                    </div>

                                    <div className="sm:text-right">
                                        <p className="text-sm font-medium text-[#587795]">
                                            {formatDate(event.eventDate)}
                                        </p>

                                        <span className="inline-block mt-2 text-xs bg-[#E8E7E3] text-[#302447] px-3 py-1 rounded-full">
                                            {event.category}
                                        </span>
                                    </div>
                                </div>
                            ))}

                            {data?.upcomingEvents.length === 0 && (
                                <p className="text-center py-8 text-gray-400">
                                    No upcoming events.
                                </p>
                            )}
                        </div>
                    </section>

                    <p className="text-center text-xs text-gray-400 mt-10">
                        ShiGuang Administration Panel
                    </p>

                </div>
            </main>
        </div>
    );
}

export default AdminDashboard;
