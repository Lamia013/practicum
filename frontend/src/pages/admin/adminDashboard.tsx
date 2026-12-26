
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

interface MonthlyRevenue {
    monthKey: string;
    monthLabel: string;
    revenue: number;
    paymentCount: number;
}

interface DailyRevenue {
    day: number;
    label: string;
    revenue: number;
    paymentCount: number;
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
    revenueYear: number;
    revenueMonth: number;
    yearlyRevenue: MonthlyRevenue[];
    dailyRevenue: DailyRevenue[];
    recentPayments: Payment[];
    upcomingEvents: UpcomingEvent[];
}

function AdminDashboard() {
    const navigate = useNavigate();

    const currentDate = new Date();

    const [data, setData] = useState<DashboardData | null>(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [revenueView, setRevenueView] = useState<"yearly" | "monthly">(
        "yearly"
    );

    const [selectedYear, setSelectedYear] = useState(
        currentDate.getFullYear()
    );

    const [selectedMonth, setSelectedMonth] = useState(
        currentDate.getMonth() + 1
    );

    const adminUser = JSON.parse(
        localStorage.getItem("adminUser") || "{}"
    );

    // Fetch dashboard data whenever selected year/month changes.
    useEffect(() => {
        let cancelled = false;

        const fetchDashboard = async () => {
            const token = localStorage.getItem("adminToken");

            if (!token) {
                navigate("/admin/login", { replace: true });
                return;
            }

            try {
                setLoading(true);
                setError("");

                const params = new URLSearchParams({
                    year: String(selectedYear),
                    month: String(selectedMonth)
                });

                const response = await fetch(
                    `${API_URL}/api/admin/dashboard?${params.toString()}`,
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

                if (!cancelled) {
                    setData(result);
                }

            } catch (err) {
                if (!cancelled) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Something went wrong."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchDashboard();

        return () => {
            cancelled = true;
        };
    }, [navigate, selectedYear, selectedMonth]);

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("en-BD", {
            style: "currency",
            currency: "BDT",
            maximumFractionDigits: 0
        }).format(amount);
    };

    const formatDate = (date: string) => {
        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Not available";
        }

        return parsedDate.toLocaleDateString("en-GB", {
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

    const monthNames = [
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December"
    ];

    const availableYears = Array.from(
        { length: 10 },
        (_, index) => currentDate.getFullYear() - index
    );

    // Revenue chart data.
    const chartData =
        revenueView === "yearly"
            ? (data?.yearlyRevenue || []).map(item => ({
                key: item.monthKey,
                label: item.monthLabel,
                revenue: item.revenue,
                paymentCount: item.paymentCount
            }))
            : (data?.dailyRevenue || []).map(item => ({
                key: String(item.day),
                label: item.label,
                revenue: item.revenue,
                paymentCount: item.paymentCount
            }));

    const maxRevenue = Math.max(
        ...chartData.map(item => item.revenue),
        0
    );

    const chartTotal = chartData.reduce(
        (total, item) => total + item.revenue,
        0
    );

    const chartPayments = chartData.reduce(
        (total, item) => total + item.paymentCount,
        0
    );

    const chartPeriod =
        revenueView === "yearly"
            ? `Revenue during ${selectedYear}`
            : `Daily revenue during ${monthNames[selectedMonth - 1]} ${selectedYear}`;

    if (loading && !data) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#E8E7E3]">
                <div className="text-center">
                    <i className="fa-solid fa-spinner fa-spin text-3xl text-[#587795]" />
                    <p className="mt-4 text-gray-600">
                        Loading dashboard...
                    </p>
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

                        {/* Heading and toggle */}
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
                            <div>
                                <h3 className="font-semibold text-[#302447] text-lg">
                                    Revenue Overview
                                </h3>
                                <p className="text-sm text-gray-500 mt-1">
                                    Actual revenue from successful payments
                                </p>
                            </div>

                            <div className="flex items-center gap-2 flex-wrap">
                                <div className="flex bg-[#F5F5F2] rounded-lg p-1">
                                    <button
                                        onClick={() => setRevenueView("yearly")}
                                        className={`px-4 py-2 text-sm rounded-md transition ${
                                            revenueView === "yearly"
                                                ? "bg-[#302447] text-white shadow-sm"
                                                : "text-gray-600 hover:text-[#302447]"
                                        }`}
                                    >
                                        Yearly
                                    </button>

                                    <button
                                        onClick={() => setRevenueView("monthly")}
                                        className={`px-4 py-2 text-sm rounded-md transition ${
                                            revenueView === "monthly"
                                                ? "bg-[#302447] text-white shadow-sm"
                                                : "text-gray-600 hover:text-[#302447]"
                                        }`}
                                    >
                                        Monthly
                                    </button>
                                </div>

                                {/* Year selector */}
                                <select
                                    value={selectedYear}
                                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                                    className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white text-[#302447] outline-none focus:border-[#B18D58]"
                                >
                                    {availableYears.map(year => (
                                        <option key={year} value={year}>
                                            {year}
                                        </option>
                                    ))}
                                </select>

                                {/* Month selector */}
                                {revenueView === "monthly" && (
                                    <select
                                        value={selectedMonth}
                                        onChange={(e) => setSelectedMonth(Number(e.target.value))}
                                        className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white text-[#302447] outline-none focus:border-[#B18D58]"
                                    >
                                        {monthNames.map((month, index) => (
                                            <option
                                                key={month}
                                                value={index + 1}
                                            >
                                                {month}
                                            </option>
                                        ))}
                                    </select>
                                )}
                            </div>
                        </div>

                        {/* Chart description */}
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                            <div>
                                <p className="text-sm font-medium text-[#302447]">
                                    {chartPeriod}
                                </p>
                                <p className="text-xs text-gray-400 mt-1">
                                    {revenueView === "yearly"
                                        ? "Each bar represents one month."
                                        : "Each bar represents one day."}
                                </p>
                            </div>

                            <span className="text-xs bg-green-50 text-green-700 px-3 py-2 rounded-full">
                                <i className="fa-solid fa-circle-check mr-1" />
                                Successful payments only
                            </span>
                        </div>

                        {/* Chart */}
                        <div className="overflow-x-auto">
                            <div className={`${
                                revenueView === "monthly"
                                    ? "min-w-[750px]"
                                    : "min-w-[600px]"
                            }`}>

                                <div className="flex items-end gap-2 sm:gap-3 h-64 border-b border-gray-200 pb-2">

                                    {chartData.map((item) => {
                                        const height =
                                            maxRevenue > 0
                                                ? (item.revenue / maxRevenue) * 100
                                                : 0;

                                        return (
                                            <div
                                                key={item.key}
                                                className="flex-1 h-full min-w-0 flex flex-col items-center justify-end group"
                                                title={`${item.label}: ${formatCurrency(item.revenue)} | ${item.paymentCount} successful payments`}
                                            >
                                                <div className="text-[10px] text-gray-500 mb-2 whitespace-nowrap">
                                                    {item.revenue > 0
                                                        ? formatCurrency(item.revenue)
                                                        : ""}
                                                </div>

                                                <div className="w-full flex-1 flex items-end">
                                                    <div
                                                        className="w-full rounded-t-md bg-[#587795] opacity-85 transition-all duration-300 group-hover:bg-[#302447]"
                                                        style={{
                                                            height: `${height}%`,
                                                            minHeight: item.revenue > 0 ? "4px" : "0px"
                                                        }}
                                                    />
                                                </div>

                                                <span className="text-[11px] text-gray-500 mt-3 whitespace-nowrap">
                                                    {item.label}
                                                </span>
                                            </div>
                                        );
                                    })}

                                </div>
                            </div>
                        </div>

                        {/* Empty state */}
                        {maxRevenue === 0 && (
                            <div className="text-center py-5">
                                <i className="fa-solid fa-chart-column text-2xl text-gray-300" />
                                <p className="text-sm text-gray-400 mt-2">
                                    No successful payment revenue recorded for this period.
                                </p>
                            </div>
                        )}

                        {/* Revenue summary */}
                        <div className="mt-6 pt-5 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-3 gap-5">

                            <div>
                                <p className="text-sm text-gray-500">
                                    {revenueView === "yearly"
                                        ? "Total revenue this year"
                                        : "Total revenue this month"}
                                </p>
                                <p className="text-xl md:text-2xl font-bold text-[#302447] mt-1">
                                    {formatCurrency(chartTotal)}
                                </p>
                            </div>

                            <div>
                                <p className="text-sm text-gray-500">
                                    Successful transactions
                                </p>
                                <p className="text-xl md:text-2xl font-bold text-[#302447] mt-1">
                                    {chartPayments}
                                </p>
                            </div>

                            <div>
                                <p className="text-sm text-gray-500">
                                    All-time recorded revenue
                                </p>
                                <p className="text-xl md:text-2xl font-bold text-[#302447] mt-1">
                                    {formatCurrency(stats?.totalRevenue ?? 0)}
                                </p>
                            </div>

                        </div>

                        {loading && (
                            <p className="text-xs text-[#587795] mt-4">
                                <i className="fa-solid fa-spinner fa-spin mr-2" />
                                Updating revenue data...
                            </p>
                        )}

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
