
import OrganizationEventManagement from "../components/OrganizationEventManagement";
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

// ================= CONFIGURATION =================

const API_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

// ================= INTERFACES =================

interface Organization {
    id?: string;
    _id?: string;
    orgName: string;
    shortName: string;
    email: string;
    location?: {
        city: string;
        road: string;
        zipCode: string;
    };
    website?: string;
    phoneNumbers?: string[];
}

interface ProfileForm {
    orgName: string;
    shortName: string;
    email: string;
    city: string;
    road: string;
    zipCode: string;
    website: string;
    phoneNumbers: string;
}

interface Statistics {
    totalEvents: number;
    upcomingEvents: number;
    ticketsSold: number;
    totalRevenue: number;
    feedbackCount: number;
}

interface MonthlyStat {
    month: string;
    year: number;
    revenue: number;
    tickets: number;
}

interface Booking {
    _id: string;
    user?: {
        firstName?: string;
        lastName?: string;
        name?: string;
        email?: string;
    };
    event?: {
        title?: string;
    };
    ticketType?: string;
    quantity?: number;
    amount?: number;
    price?: number;
    status?: string;
    date?: string;
    createdAt?: string;
}

interface UpcomingEvent {
    _id: string;
    title: string;
    image?: string;
    venue?: string;
    location?: string;
    eventDate: string;
    totalSeats?: number;
}

interface RecentFeedback {
    _id: string;
    user?: {
        firstName?: string;
        lastName?: string;
        name?: string;
    };
    event?: {
        title?: string;
    };
    rating: number;
    comment: string;
    date?: string;
    createdAt?: string;
}

interface DashboardResponse {
    success: boolean;
    message?: string;
    organization?: Organization;
    statistics?: Statistics;
    monthlyStats?: MonthlyStat[];
    recentBookings?: Booking[];
    upcomingEventList?: UpcomingEvent[];
    recentFeedback?: RecentFeedback[];
}

interface ApiResponse {
    success: boolean;
    message?: string;
    organization?: Organization;
}

// ================= DEFAULT DATA =================

const emptyStatistics: Statistics = {
    totalEvents: 0,
    upcomingEvents: 0,
    ticketsSold: 0,
    totalRevenue: 0,
    feedbackCount: 0
};

const emptyProfileForm: ProfileForm = {
    orgName: "",
    shortName: "",
    email: "",
    city: "",
    road: "",
    zipCode: "",
    website: "",
    phoneNumbers: ""
};

// ================= HELPERS =================

const formatCurrency = (amount: number) => {
    return `৳${(amount || 0).toLocaleString("en-BD")}`;
};

const formatDate = (date?: string) => {
    if (!date) return "Date unavailable";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
        return "Date unavailable";
    }

    return parsed.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

const getCustomerName = (
    user?: Booking["user"] | RecentFeedback["user"]
) => {
    if (!user) return "Customer";

    return (
        user.name ||
        `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
        "Customer"
    );
};

const createProfileForm = (org: Organization): ProfileForm => ({
    orgName: org.orgName || "",
    shortName: org.shortName || "",
    email: org.email || "",
    city: org.location?.city || "",
    road: org.location?.road || "",
    zipCode: org.location?.zipCode || "",
    website: org.website || "",
    phoneNumbers: org.phoneNumbers?.join(", ") || ""
});

// ================= NAVIGATION =================

const navigation = [
    {
        id: "overview",
        label: "Overview",
        icon: "fa-chart-pie",
        description: "Your organization at a glance"
    },
    {
        id: "analytics",
        label: "Analytics",
        icon: "fa-chart-line",
        description: "Revenue and ticket performance"
    },
    {
        id: "events",
        label: "My Events",
        icon: "fa-calendar-days",
        description: "Manage your events"
    },
    {
        id: "bookings",
        label: "Recent Bookings",
        icon: "fa-ticket",
        description: "Customer ticket bookings"
    },
    {
        id: "feedback",
        label: "Feedback",
        icon: "fa-comments",
        description: "Customer reviews and ratings"
    },
    {
        id: "organization-profile",
        label: "Organization Profile",
        icon: "fa-building",
        description: "Your registered organization details"
    }
];

const validTabs = navigation.map(item => item.id);

// ================= STAT CARD =================

interface StatCardProps {
    title: string;
    value: string;
    description: string;
    icon: string;
}

function StatCard({
    title,
    value,
    description,
    icon
}: StatCardProps) {
    return (
        <div className="bg-white border border-[#EEEEEA] rounded-xl p-5 hover:shadow-md transition">
            <div className="flex justify-between items-start gap-3">
                <div className="min-w-0">
                    <p className="text-sm text-[#888]">{title}</p>
                    <h3 className="text-2xl font-bold text-[#302447] mt-3 break-words">
                        {value}
                    </h3>
                </div>

                <div className="w-11 h-11 shrink-0 rounded-xl bg-[#EEF1F3] flex items-center justify-center">
                    <i className={`fa-solid ${icon} text-lg text-[#587795]`} />
                </div>
            </div>

            <p className="text-xs text-[#999] mt-4">{description}</p>
        </div>
    );
}

// ================= MAIN DASHBOARD =================

function OrganizationDashboard() {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();

    // ================= ACTIVE TAB =================

    const initialTab = searchParams.get("tab") || "overview";

    const [activeTab, setActiveTab] = useState(
        validTabs.includes(initialTab) ? initialTab : "overview"
    );

    // ================= DASHBOARD STATES =================

    const [organization, setOrganization] =
        useState<Organization | null>(null);

    const [statistics, setStatistics] =
        useState<Statistics>(emptyStatistics);

    const [monthlyStats, setMonthlyStats] =
        useState<MonthlyStat[]>([]);

    const [recentBookings, setRecentBookings] =
        useState<Booking[]>([]);

    const [upcomingEvents, setUpcomingEvents] =
        useState<UpcomingEvent[]>([]);

    const [recentFeedback, setRecentFeedback] =
        useState<RecentFeedback[]>([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // ================= PROFILE EDITING STATES =================

    const [isEditingProfile, setIsEditingProfile] = useState(false);

    const [profileForm, setProfileForm] =
        useState<ProfileForm>(emptyProfileForm);

    const [savingProfile, setSavingProfile] = useState(false);
    const [profileMessage, setProfileMessage] = useState("");
    const [profileError, setProfileError] = useState("");

    // ================= PASSWORD STATES =================

    const [newPassword, setNewPassword] = useState("");
    const [updatingPassword, setUpdatingPassword] = useState(false);
    const [passwordMessage, setPasswordMessage] = useState("");
    const [passwordError, setPasswordError] = useState("");

    // ================= PROFILE FORM INITIALIZATION =================

    useEffect(() => {
        if (organization) {
            setProfileForm(createProfileForm(organization));
        }
    }, [organization]);

    // ================= TAB HANDLER =================

    const changeTab = (tab: string) => {
        if (!validTabs.includes(tab)) return;

        setActiveTab(tab);
        setSearchParams({ tab });

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };

    useEffect(() => {
        const tab = searchParams.get("tab") || "overview";

        if (validTabs.includes(tab)) {
            setActiveTab(tab);
        } else {
            setActiveTab("overview");
        }
    }, [searchParams]);

    // ================= LOGOUT =================

    const handleLogout = () => {
        const confirmed = window.confirm(
            "Are you sure you want to log out?"
        );

        if (!confirmed) return;

        localStorage.removeItem("orgToken");
        localStorage.removeItem("orgUser");

        window.dispatchEvent(new Event("authChanged"));

        navigate("/authentication", {
            replace: true
        });
    };

    // ================= FETCH DASHBOARD =================

    const fetchDashboard = useCallback(async () => {
        const token = localStorage.getItem("orgToken");

        if (!token) {
            navigate("/authentication", {
                replace: true
            });
            return;
        }

        setLoading(true);
        setError("");

        try {
            const response = await fetch(
                `${API_URL}/api/organization/dashboard`,
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    }
                }
            );

            const data: DashboardResponse = await response.json();

            if (response.status === 401 || response.status === 403) {
                localStorage.removeItem("orgToken");
                localStorage.removeItem("orgUser");

                window.dispatchEvent(new Event("authChanged"));

                navigate("/authentication", {
                    replace: true
                });

                return;
            }

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to load organization dashboard."
                );
            }

            if (data.organization) {
                setOrganization(data.organization);

                localStorage.setItem(
                    "orgUser",
                    JSON.stringify(data.organization)
                );
            } else {
                const stored = localStorage.getItem("orgUser");

                if (stored) {
                    setOrganization(JSON.parse(stored));
                }
            }

            setStatistics({
                ...emptyStatistics,
                ...data.statistics
            });

            setMonthlyStats(data.monthlyStats || []);
            setRecentBookings(data.recentBookings || []);
            setUpcomingEvents(data.upcomingEventList || []);
            setRecentFeedback(data.recentFeedback || []);

        } catch (err) {
            console.error("Organization dashboard error:", err);

            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong."
            );

        } finally {
            setLoading(false);
        }
    }, [navigate]);

    // ================= INITIAL LOAD =================

    useEffect(() => {
        const stored = localStorage.getItem("orgUser");

        if (stored) {
            try {
                setOrganization(JSON.parse(stored));
            } catch {
                localStorage.removeItem("orgUser");
            }
        }

        fetchDashboard();
    }, [fetchDashboard]);

    // ================= PROFILE FORM HANDLER =================

    const handleProfileChange = (
        field: keyof ProfileForm,
        value: string
    ) => {
        setProfileForm(previous => ({
            ...previous,
            [field]: value
        }));
    };

    // ================= SAVE ORGANIZATION PROFILE =================

    const handleSaveProfile = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        const token = localStorage.getItem("orgToken");

        if (!token) {
            navigate("/authentication", { replace: true });
            return;
        }

        setSavingProfile(true);
        setProfileMessage("");
        setProfileError("");

        try {
            const phoneNumbers = profileForm.phoneNumbers
                .split(",")
                .map(phone => phone.trim())
                .filter(Boolean);

            const response = await fetch(
                `${API_URL}/api/organization/profile`,
                {
                    method: "PATCH",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        orgName: profileForm.orgName.trim(),
                        shortName: profileForm.shortName.trim(),
                        email: profileForm.email.trim(),
                        location: {
                            city: profileForm.city.trim(),
                            road: profileForm.road.trim(),
                            zipCode: profileForm.zipCode.trim()
                        },
                        website: profileForm.website.trim(),
                        phoneNumbers
                    })
                }
            );

            const data: ApiResponse = await response.json();

            if (response.status === 401 || response.status === 403) {
                localStorage.removeItem("orgToken");
                localStorage.removeItem("orgUser");

                window.dispatchEvent(new Event("authChanged"));

                navigate("/authentication", { replace: true });
                return;
            }

            if (!response.ok || !data.success || !data.organization) {
                throw new Error(
                    data.message || "Unable to update organization profile."
                );
            }

            // Update React state
            setOrganization(data.organization);

            // Update saved organization information
            localStorage.setItem(
                "orgUser",
                JSON.stringify(data.organization)
            );

            setProfileForm(createProfileForm(data.organization));

            setIsEditingProfile(false);

            setProfileMessage(
                "Your organization profile has been updated successfully."
            );

        } catch (err) {
            console.error("Profile update error:", err);

            setProfileError(
                err instanceof Error
                    ? err.message
                    : "Failed to update organization profile."
            );

        } finally {
            setSavingProfile(false);
        }
    };

    // ================= CANCEL PROFILE EDIT =================

    const handleCancelProfileEdit = () => {
        if (organization) {
            setProfileForm(createProfileForm(organization));
        }

        setIsEditingProfile(false);
        setProfileError("");
        setProfileMessage("");
    };

    // ================= UPDATE PASSWORD =================

    const handlePasswordUpdate = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        const token = localStorage.getItem("orgToken");

        if (!token) {
            navigate("/authentication", { replace: true });
            return;
        }

        if (newPassword.length < 8) {
            setPasswordError(
                "Your new password must contain at least 8 characters."
            );
            return;
        }

        setUpdatingPassword(true);
        setPasswordMessage("");
        setPasswordError("");

        try {
            const response = await fetch(
                `${API_URL}/api/organization/password`,
                {
                    method: "PATCH",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        newPassword
                    })
                }
            );

            const data: ApiResponse = await response.json();

            if (response.status === 401 || response.status === 403) {
                localStorage.removeItem("orgToken");
                localStorage.removeItem("orgUser");

                window.dispatchEvent(new Event("authChanged"));

                navigate("/authentication", { replace: true });
                return;
            }

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to update password."
                );
            }

            setNewPassword("");

            setPasswordMessage(
                "Your password has been updated successfully."
            );

        } catch (err) {
            console.error("Password update error:", err);

            setPasswordError(
                err instanceof Error
                    ? err.message
                    : "Failed to update password."
            );

        } finally {
            setUpdatingPassword(false);
        }
    };

    // ================= CHART DATA =================

    const maxRevenue = Math.max(
        1,
        ...monthlyStats.map(item => item.revenue || 0)
    );

    const maxTickets = Math.max(
        1,
        ...monthlyStats.map(item => item.tickets || 0)
    );

    // ================= ACTIVE PAGE INFORMATION =================

    const currentPage = navigation.find(
        item => item.id === activeTab
    );

    // ================= LOADING =================

    if (loading) {
        return (
            <div className="min-h-[70vh] flex flex-col items-center justify-center bg-[#F4F5F5]">
                <div className="w-10 h-10 border-4 border-[#DCE4EA] border-t-[#587795] rounded-full animate-spin" />

                <p className="text-sm text-[#81788e] mt-4">
                    Loading organization dashboard...
                </p>
            </div>
        );
    }

    // ================= DASHBOARD =================

    return (
        <div className="min-h-screen bg-[#F4F5F5] text-[#424B56] border-t-2 border-[#E8E7E3] -mb-8">

            <div className="w-full flex flex-col lg:flex-row">

                {/* =====================================
                    LEFT SIDEBAR
                ===================================== */}

                <aside className="w-full lg:w-[235px] xl:w-[255px] shrink-0 bg-white border-r border-[#E8E7E3]">

                    <div className="px-5 pt-7 pb-5">

                        <div className="text-center mb-7">
                            <h1 className="text-3xl font-bold">
                                <span className="text-[#587795]">Shi</span>
                                <span className="text-[#B18D58]">Guang</span>
                            </h1>

                            <p className="text-[10px] text-[#999] mt-2 tracking-[2px] uppercase">
                                Organization Panel
                            </p>
                        </div>

                        <div className="flex flex-col items-center text-center">

                            <div className="w-[76px] h-[76px] rounded-full bg-[#EEF1F3] flex items-center justify-center text-[#587795] text-3xl">
                                <i className="fa-solid fa-building" />
                            </div>

                            <h2 className="font-semibold text-[#302B43] mt-3 text-base">
                                {organization?.shortName || "Organization"}
                            </h2>

                            <p className="text-xs text-[#999] mt-1 break-all">
                                {organization?.orgName || ""}
                            </p>

                            <p className="text-[11px] text-[#B18D58] mt-2">
                                Organization Account
                            </p>
                        </div>
                    </div>

                    {/* NAVIGATION */}

                    <div className="px-3 pb-5">

                        <p className="text-[10px] font-bold tracking-[1.5px] text-[#AAA] uppercase px-3 mb-2">
                            Main Menu
                        </p>

                        <div className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0">

                            {navigation.map(item => (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => changeTab(item.id)}
                                    className={`shrink-0 w-full flex items-center gap-3 px-3 py-3 rounded-md text-left text-sm transition-all ${
                                        activeTab === item.id
                                            ? "bg-[#EEF1F1] text-[#587795] font-semibold"
                                            : "text-[#424B56] hover:bg-[#F7F8F8]"
                                    }`}
                                >
                                    <i className={`fa-solid ${item.icon} w-4 text-center`} />

                                    <span>{item.label}</span>

                                    {activeTab === item.id && (
                                        <i className="fa-solid fa-chevron-right ml-auto text-[10px]" />
                                    )}
                                </button>
                            ))}

                        </div>

                        <div className="border-t border-[#EEEEEA] my-5" />

                        <button
                            type="button"
                            onClick={() => navigate("/events")}
                            className="w-full flex items-center gap-3 px-3 py-3 rounded-md text-sm text-[#424B56] hover:bg-[#F7F8F8] transition"
                        >
                            <i className="fa-solid fa-compass w-4 text-center" />
                            Explore Events
                        </button>

                        <button
                            type="button"
                            onClick={handleLogout}
                            className="w-full mt-2 flex items-center gap-3 px-3 py-3 rounded-md text-sm text-[#424B56] hover:bg-[#FCEEEE] hover:text-[#C65F5F] transition"
                        >
                            <i className="fa-solid fa-arrow-right-from-bracket w-4 text-center" />
                            Sign Out
                        </button>

                    </div>
                </aside>

                {/* =====================================
                    MAIN CONTENT
                ===================================== */}

                <main className="flex-1 min-w-0 px-4 py-6 md:px-7 md:py-8 xl:px-10">

                    <div className="max-w-6xl mx-auto">

                        {/* PAGE HEADER */}

                        <div className="mb-6">

                            <div className="flex flex-wrap justify-between items-center gap-4">

                                <div>
                                    <h1 className="text-xl md:text-2xl font-semibold text-[#302B43]">
                                        {currentPage?.label || "Overview"}
                                    </h1>

                                    <p className="text-xs md:text-sm text-[#999] mt-1">
                                        {currentPage?.description}
                                    </p>
                                </div>

                                <div className="flex items-center gap-2">

                                    <div className="w-9 h-9 rounded-full bg-white border border-[#EEEEEA] flex items-center justify-center text-[#587795]">
                                        <i className="fa-solid fa-building" />
                                    </div>

                                    <div className="hidden sm:block">
                                        <p className="text-xs font-semibold text-[#302B43]">
                                            {organization?.shortName || "Organization"}
                                        </p>

                                        <p className="text-[10px] text-[#999]">
                                            Organization Account
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="w-full h-px bg-[#E8E7E3] mt-5" />
                        </div>

                        {/* ERROR MESSAGE */}

                        {error && (
                            <div className="mb-6 bg-white border border-red-200 rounded-lg px-5 py-4 flex flex-wrap justify-between items-center gap-4">
                                <p className="text-sm text-red-600">
                                    <i className="fa-solid fa-circle-exclamation mr-2" />
                                    {error}
                                </p>

                                <button
                                    type="button"
                                    onClick={fetchDashboard}
                                    className="text-sm font-semibold text-red-600 underline"
                                >
                                    Retry
                                </button>
                            </div>
                        )}

                        {/* =====================================
                            OVERVIEW
                        ===================================== */}

                        {activeTab === "overview" && (
                            <div className="space-y-7">

                                <section className="bg-white rounded-xl border border-[#EEEEEA] p-6 md:p-8">

                                    <div className="flex flex-wrap justify-between items-center gap-5">

                                        <div>
                                            <p className="text-sm text-[#999]">
                                                Welcome back,
                                            </p>

                                            <h2 className="text-2xl md:text-3xl font-bold text-[#302447] mt-1">
                                                {organization?.orgName || "Organization"}
                                            </h2>

                                            <p className="text-sm text-[#81788e] mt-2">
                                                Here's what's happening with your events.
                                            </p>
                                        </div>

                                        <div className="w-16 h-16 rounded-2xl bg-[#EEF1F3] flex items-center justify-center">
                                            <i className="fa-solid fa-building text-3xl text-[#587795]" />
                                        </div>
                                    </div>

                                    <div className="w-full h-[2px] bg-[#B18D58] mt-6 opacity-60" />
                                </section>

                                {/* STATISTICS */}

                                <section>

                                    <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
                                        <h3 className="text-lg font-semibold text-[#302447]">
                                            Performance Summary
                                        </h3>

                                        <span className="text-xs text-[#999]">
                                            Live database statistics
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">

                                        <StatCard
                                            title="Total Events"
                                            value={statistics.totalEvents.toLocaleString()}
                                            description="All events created by you"
                                            icon="fa-calendar-days"
                                        />

                                        <StatCard
                                            title="Upcoming Events"
                                            value={statistics.upcomingEvents.toLocaleString()}
                                            description="Events scheduled for the future"
                                            icon="fa-calendar-check"
                                        />

                                        <StatCard
                                            title="Tickets Sold"
                                            value={statistics.ticketsSold.toLocaleString()}
                                            description="Confirmed tickets"
                                            icon="fa-ticket"
                                        />

                                        <StatCard
                                            title="Total Revenue"
                                            value={formatCurrency(statistics.totalRevenue)}
                                            description="Revenue from successful payments"
                                            icon="fa-wallet"
                                        />

                                        <StatCard
                                            title="Feedback"
                                            value={statistics.feedbackCount.toLocaleString()}
                                            description="Customer feedback received"
                                            icon="fa-comments"
                                        />
                                    </div>
                                </section>

                                {/* QUICK NAVIGATION */}

                                <section className="bg-white rounded-xl border border-[#EEEEEA] p-6">

                                    <h3 className="text-lg font-semibold text-[#302447]">
                                        Manage Your Organization
                                    </h3>

                                    <p className="text-sm text-[#999] mt-1 mb-5">
                                        Quickly access your organization management tools.
                                    </p>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">

                                        {navigation
                                            .filter(item => item.id !== "overview")
                                            .map(item => (
                                                <button
                                                    key={item.id}
                                                    type="button"
                                                    onClick={() => changeTab(item.id)}
                                                    className="flex items-center gap-3 p-4 text-left border border-[#EEEEEA] rounded-lg hover:bg-[#F5F7F7] hover:border-[#C7D3DC] transition"
                                                >
                                                    <div className="w-10 h-10 shrink-0 rounded-lg bg-[#EEF1F3] flex items-center justify-center text-[#587795]">
                                                        <i className={`fa-solid ${item.icon}`} />
                                                    </div>

                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-sm font-semibold text-[#302447]">
                                                            {item.label}
                                                        </p>

                                                        <p className="text-[11px] text-[#999] mt-1">
                                                            {item.description}
                                                        </p>
                                                    </div>

                                                    <i className="fa-solid fa-arrow-right text-xs text-[#B18D58]" />
                                                </button>
                                            ))}
                                    </div>
                                </section>
                            </div>
                        )}

                        {/* =====================================
                            ANALYTICS
                        ===================================== */}

                        {activeTab === "analytics" && (
                            <section className="bg-white border border-[#EEEEEA] rounded-xl p-5 md:p-7">

                                <div className="mb-7">
                                    <h2 className="text-lg font-semibold text-[#302447]">
                                        Monthly Performance
                                    </h2>

                                    <p className="text-sm text-[#999] mt-1">
                                        Revenue and confirmed ticket sales by month.
                                    </p>
                                </div>

                                {monthlyStats.length === 0 ? (
                                    <div className="py-16 text-center">
                                        <i className="fa-solid fa-chart-column text-4xl text-[#B18D58]" />

                                        <p className="text-sm text-[#999] mt-4">
                                            No monthly performance data available yet.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-10">

                                        {/* REVENUE CHART */}

                                        <div>
                                            <h3 className="text-sm font-semibold text-[#424B56] mb-6">
                                                Monthly Revenue
                                            </h3>

                                            <div className="h-64 flex items-end gap-2 md:gap-3 border-b border-l border-[#E8E7E3] px-2 md:px-3">

                                                {monthlyStats.map((item, index) => (
                                                    <div
                                                        key={`${item.year}-${item.month}-${index}`}
                                                        className="flex-1 h-full flex flex-col justify-end items-center min-w-0"
                                                    >
                                                        <span className="text-[9px] md:text-[10px] text-[#81788e] mb-2 text-center">
                                                            {formatCurrency(item.revenue)}
                                                        </span>

                                                        <div
                                                            title={`${item.month} ${item.year}: ${formatCurrency(item.revenue)}`}
                                                            className="w-full max-w-12 bg-[#587795] hover:bg-[#B18D58] rounded-t-md transition-all"
                                                            style={{
                                                                height: `${Math.max(
                                                                    3,
                                                                    (item.revenue / maxRevenue) * 165
                                                                )}px`
                                                            }}
                                                        />

                                                        <span className="text-[9px] md:text-[10px] text-[#81788e] mt-3 mb-2 whitespace-nowrap">
                                                            {item.month}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {/* TICKET CHART */}

                                        <div>
                                            <h3 className="text-sm font-semibold text-[#424B56] mb-6">
                                                Monthly Tickets Sold
                                            </h3>

                                            <div className="h-64 flex items-end gap-2 md:gap-3 border-b border-l border-[#E8E7E3] px-2 md:px-3">

                                                {monthlyStats.map((item, index) => (
                                                    <div
                                                        key={`${item.year}-${item.month}-${index}`}
                                                        className="flex-1 h-full flex flex-col justify-end items-center min-w-0"
                                                    >
                                                        <span className="text-[10px] text-[#81788e] mb-2">
                                                            {item.tickets}
                                                        </span>

                                                        <div
                                                            title={`${item.month} ${item.year}: ${item.tickets} tickets`}
                                                            className="w-full max-w-12 bg-[#B18D58] hover:bg-[#587795] rounded-t-md transition-all"
                                                            style={{
                                                                height: `${Math.max(
                                                                    3,
                                                                    (item.tickets / maxTickets) * 165
                                                                )}px`
                                                            }}
                                                        />

                                                        <span className="text-[9px] md:text-[10px] text-[#81788e] mt-3 mb-2 whitespace-nowrap">
                                                            {item.month}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </section>
                        )}

                        {/* =====================================
                            MY EVENTS
                        ===================================== */}

                        {activeTab === "events" && (
                            <OrganizationEventManagement />
                        )}

                        {/* =====================================
                            RECENT BOOKINGS
                        ===================================== */}

                        {activeTab === "bookings" && (
                            <section className="bg-white border border-[#EEEEEA] rounded-xl p-5 md:p-7">

                                <div className="mb-6">
                                    <h2 className="text-lg font-semibold text-[#302447]">
                                        Recent Bookings
                                    </h2>

                                    <p className="text-sm text-[#999] mt-1">
                                        Latest customer ticket bookings.
                                    </p>
                                </div>

                                {recentBookings.length === 0 ? (
                                    <div className="text-center py-16">
                                        <i className="fa-solid fa-ticket text-4xl text-[#B7C5D0]" />

                                        <h3 className="font-semibold text-[#302447] mt-4">
                                            No bookings available
                                        </h3>

                                        <p className="text-sm text-[#999] mt-2">
                                            Customer bookings will appear here.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm text-left">
                                            <thead>
                                                <tr className="border-b border-[#E8E7E3] text-xs uppercase text-[#999]">
                                                    <th className="py-4 pr-4 font-medium">Customer</th>
                                                    <th className="py-4 pr-4 font-medium">Event</th>
                                                    <th className="py-4 pr-4 font-medium">Ticket Type</th>
                                                    <th className="py-4 pr-4 font-medium">Amount</th>
                                                    <th className="py-4 pr-4 font-medium">Status</th>
                                                    <th className="py-4 font-medium">Date</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {recentBookings.map(booking => (
                                                    <tr
                                                        key={booking._id}
                                                        className="border-b border-[#F0F0ED] last:border-0"
                                                    >
                                                        <td className="py-5 pr-4 font-medium text-[#424B56]">
                                                            {getCustomerName(booking.user)}
                                                        </td>

                                                        <td className="py-5 pr-4 text-[#424B56]">
                                                            {booking.event?.title || "Event"}
                                                        </td>

                                                        <td className="py-5 pr-4 text-[#81788e]">
                                                            {booking.ticketType || "N/A"}
                                                        </td>

                                                        <td className="py-5 pr-4 font-semibold text-[#302447] whitespace-nowrap">
                                                            {formatCurrency(
                                                                booking.amount ?? booking.price ?? 0
                                                            )}
                                                        </td>

                                                        <td className="py-5 pr-4">
                                                            <span
                                                                className={`px-3 py-1.5 rounded-full text-[10px] font-semibold ${
                                                                    booking.status === "Confirmed" ||
                                                                    booking.status === "SUCCESS"
                                                                        ? "bg-[#E4F2E9] text-[#43815C]"
                                                                        : booking.status === "Cancelled" ||
                                                                            booking.status === "FAILED"
                                                                            ? "bg-[#FBE7E5] text-[#BB625A]"
                                                                            : "bg-[#FBF2D9] text-[#A27D31]"
                                                                }`}
                                                            >
                                                                {booking.status || "Pending"}
                                                            </span>
                                                        </td>

                                                        <td className="py-5 text-[#81788e] whitespace-nowrap">
                                                            {formatDate(booking.date || booking.createdAt)}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </section>
                        )}

                        {/* =====================================
                            FEEDBACK
                        ===================================== */}

                        {activeTab === "feedback" && (
                            <section className="bg-white border border-[#EEEEEA] rounded-xl p-5 md:p-7">

                                <div className="mb-6">
                                    <h2 className="text-lg font-semibold text-[#302447]">
                                        Customer Feedback
                                    </h2>

                                    <p className="text-sm text-[#999] mt-1">
                                        See what customers think about your events.
                                    </p>
                                </div>

                                {recentFeedback.length === 0 ? (
                                    <div className="text-center py-16">
                                        <i className="fa-regular fa-comments text-4xl text-[#B7C5D0]" />

                                        <h3 className="font-semibold text-[#302447] mt-4">
                                            No feedback received yet
                                        </h3>

                                        <p className="text-sm text-[#999] mt-2">
                                            Customer reviews will appear here.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {recentFeedback.map(feedback => (
                                            <div
                                                key={feedback._id}
                                                className="border border-[#EEEEEA] rounded-xl p-5 hover:bg-[#FAFAF9] transition"
                                            >
                                                <div className="flex flex-wrap justify-between gap-3">
                                                    <div>
                                                        <h3 className="text-sm font-semibold text-[#302447]">
                                                            {getCustomerName(feedback.user)}
                                                        </h3>

                                                        <p className="text-xs text-[#81788e] mt-1">
                                                            {feedback.event?.title || "Event"}
                                                        </p>
                                                    </div>

                                                    <div className="text-right">
                                                        <div className="text-[#B18D58] text-sm">
                                                            {Array.from({ length: 5 }).map((_, index) => (
                                                                <i
                                                                    key={index}
                                                                    className={`fa-star ${
                                                                        index < feedback.rating
                                                                            ? "fa-solid"
                                                                            : "fa-regular"
                                                                    }`}
                                                                />
                                                            ))}
                                                        </div>

                                                        <p className="text-xs text-[#999] mt-1">
                                                            {formatDate(feedback.date || feedback.createdAt)}
                                                        </p>
                                                    </div>
                                                </div>

                                                <p className="text-sm text-[#424B56] mt-4 leading-relaxed">
                                                    {feedback.comment}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </section>
                        )}

                        {/* =====================================
                            ORGANIZATION PROFILE
                        ===================================== */}

                        {activeTab === "organization-profile" && (
                            <div className="space-y-6">

                                {/* PROFILE INFORMATION */}

                                <section className="bg-white border border-[#EEEEEA] rounded-xl overflow-hidden">

                                    <div className="px-6 py-5 border-b border-[#E8E7E3] flex flex-wrap justify-between items-center gap-3">

                                        <div>
                                            <h2 className="text-lg font-semibold text-[#302447]">
                                                Organization Information
                                            </h2>

                                            <p className="text-xs text-[#999] mt-1">
                                                View and update your registered organization details.
                                            </p>
                                        </div>

                                        {!isEditingProfile && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (organization) {
                                                        setProfileForm(createProfileForm(organization));
                                                    }

                                                    setProfileMessage("");
                                                    setProfileError("");
                                                    setIsEditingProfile(true);
                                                }}
                                                className="px-5 py-2.5 rounded-lg bg-[#587795] hover:bg-[#424B56] text-white text-sm font-semibold transition"
                                            >
                                                <i className="fa-solid fa-pen-to-square mr-2" />
                                                Edit Profile
                                            </button>
                                        )}
                                    </div>

                                    <div className="p-6 md:p-8">

                                        {/* ORGANIZATION IDENTITY */}

                                        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 mb-8">

                                            <div className="w-20 h-20 rounded-full bg-[#EEF1F3] flex items-center justify-center text-[#587795] text-3xl shrink-0">
                                                <i className="fa-solid fa-building" />
                                            </div>

                                            <div className="text-center sm:text-left">
                                                <h3 className="text-xl font-semibold text-[#302447]">
                                                    {organization?.orgName || "Organization"}
                                                </h3>

                                                <p className="text-sm text-[#999] mt-1">
                                                    {organization?.shortName || ""}
                                                </p>

                                                <p className="text-xs text-[#B18D58] mt-2">
                                                    Registered Organization
                                                </p>
                                            </div>
                                        </div>

                                        <div className="border-t border-[#EEEEEA] mb-7" />

                                        {/* PROFILE SUCCESS MESSAGE */}

                                        {profileMessage && (
                                            <div className="mb-6 p-4 rounded-lg bg-[#EAF5EE] border border-[#CDE7D5] text-sm text-[#43815C]">
                                                <i className="fa-solid fa-circle-check mr-2" />
                                                {profileMessage}
                                            </div>
                                        )}

                                        {/* PROFILE ERROR MESSAGE */}

                                        {profileError && (
                                            <div className="mb-6 p-4 rounded-lg bg-[#FCEEEE] border border-[#F2CECE] text-sm text-[#BB625A]">
                                                <i className="fa-solid fa-circle-exclamation mr-2" />
                                                {profileError}
                                            </div>
                                        )}

                                        {isEditingProfile ? (

                                            /* EDIT PROFILE FORM */

                                            <form
                                                onSubmit={handleSaveProfile}
                                                className="space-y-6"
                                            >

                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                                                    {/* ORGANIZATION NAME */}

                                                    <div>
                                                        <label className="block text-xs font-semibold text-[#777] mb-2">
                                                            Organization Name *
                                                        </label>

                                                        <input
                                                            type="text"
                                                            required
                                                            value={profileForm.orgName}
                                                            onChange={e =>
                                                                handleProfileChange("orgName", e.target.value)
                                                            }
                                                            placeholder="Organization name"
                                                            className="w-full border border-[#E5E5E0] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#587795] focus:ring-1 focus:ring-[#587795]"
                                                        />
                                                    </div>

                                                    {/* SHORT NAME */}

                                                    <div>
                                                        <label className="block text-xs font-semibold text-[#777] mb-2">
                                                            Short Name *
                                                        </label>

                                                        <input
                                                            type="text"
                                                            required
                                                            value={profileForm.shortName}
                                                            onChange={e =>
                                                                handleProfileChange("shortName", e.target.value)
                                                            }
                                                            placeholder="Short name"
                                                            className="w-full border border-[#E5E5E0] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#587795] focus:ring-1 focus:ring-[#587795]"
                                                        />
                                                    </div>

                                                    {/* EMAIL */}

                                                    <div>
                                                        <label className="block text-xs font-semibold text-[#777] mb-2">
                                                            Email Address *
                                                        </label>

                                                        <input
                                                            type="email"
                                                            required
                                                            value={profileForm.email}
                                                            onChange={e =>
                                                                handleProfileChange("email", e.target.value)
                                                            }
                                                            placeholder="organization@example.com"
                                                            className="w-full border border-[#E5E5E0] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#587795] focus:ring-1 focus:ring-[#587795]"
                                                        />

                                                        <p className="text-[11px] text-[#999] mt-1">
                                                            This email will also be used for future logins.
                                                        </p>
                                                    </div>

                                                    {/* WEBSITE */}

                                                    <div>
                                                        <label className="block text-xs font-semibold text-[#777] mb-2">
                                                            Website
                                                        </label>

                                                        <input
                                                            type="text"
                                                            value={profileForm.website}
                                                            onChange={e =>
                                                                handleProfileChange("website", e.target.value)
                                                            }
                                                            placeholder="https://example.com"
                                                            className="w-full border border-[#E5E5E0] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#587795] focus:ring-1 focus:ring-[#587795]"
                                                        />
                                                    </div>

                                                    {/* ROAD */}

                                                    <div>
                                                        <label className="block text-xs font-semibold text-[#777] mb-2">
                                                            Road / Street *
                                                        </label>

                                                        <input
                                                            type="text"
                                                            required
                                                            value={profileForm.road}
                                                            onChange={e =>
                                                                handleProfileChange("road", e.target.value)
                                                            }
                                                            placeholder="Road or street"
                                                            className="w-full border border-[#E5E5E0] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#587795] focus:ring-1 focus:ring-[#587795]"
                                                        />
                                                    </div>

                                                    {/* CITY */}

                                                    <div>
                                                        <label className="block text-xs font-semibold text-[#777] mb-2">
                                                            City *
                                                        </label>

                                                        <input
                                                            type="text"
                                                            required
                                                            value={profileForm.city}
                                                            onChange={e =>
                                                                handleProfileChange("city", e.target.value)
                                                            }
                                                            placeholder="City"
                                                            className="w-full border border-[#E5E5E0] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#587795] focus:ring-1 focus:ring-[#587795]"
                                                        />
                                                    </div>

                                                    {/* ZIP CODE */}

                                                    <div>
                                                        <label className="block text-xs font-semibold text-[#777] mb-2">
                                                            ZIP Code *
                                                        </label>

                                                        <input
                                                            type="text"
                                                            required
                                                            value={profileForm.zipCode}
                                                            onChange={e =>
                                                                handleProfileChange("zipCode", e.target.value)
                                                            }
                                                            placeholder="ZIP code"
                                                            className="w-full border border-[#E5E5E0] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#587795] focus:ring-1 focus:ring-[#587795]"
                                                        />
                                                    </div>

                                                    {/* PHONE NUMBERS */}

                                                    <div>
                                                        <label className="block text-xs font-semibold text-[#777] mb-2">
                                                            Contact Numbers
                                                        </label>

                                                        <input
                                                            type="text"
                                                            value={profileForm.phoneNumbers}
                                                            onChange={e =>
                                                                handleProfileChange("phoneNumbers", e.target.value)
                                                            }
                                                            placeholder="017XXXXXXXX, 018XXXXXXXX"
                                                            className="w-full border border-[#E5E5E0] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#587795] focus:ring-1 focus:ring-[#587795]"
                                                        />

                                                        <p className="text-[11px] text-[#999] mt-1">
                                                            Separate multiple numbers with commas.
                                                        </p>
                                                    </div>

                                                </div>

                                                {/* FORM BUTTONS */}

                                                <div className="flex flex-wrap justify-end gap-3 border-t border-[#EEEEEA] pt-6">

                                                    <button
                                                        type="button"
                                                        onClick={handleCancelProfileEdit}
                                                        disabled={savingProfile}
                                                        className="px-5 py-2.5 rounded-lg border border-[#DDDDDA] text-[#666] text-sm font-semibold hover:bg-[#F7F7F5] transition disabled:opacity-50"
                                                    >
                                                        Cancel
                                                    </button>

                                                    <button
                                                        type="submit"
                                                        disabled={savingProfile}
                                                        className="px-6 py-2.5 rounded-lg bg-[#587795] hover:bg-[#424B56] text-white text-sm font-semibold transition disabled:opacity-60"
                                                    >
                                                        {savingProfile ? (
                                                            <>
                                                                <i className="fa-solid fa-spinner fa-spin mr-2" />
                                                                Saving...
                                                            </>
                                                        ) : (
                                                            <>
                                                                <i className="fa-solid fa-floppy-disk mr-2" />
                                                                Save Changes
                                                            </>
                                                        )}
                                                    </button>
                                                </div>

                                            </form>

                                        ) : (

                                            /* READ-ONLY PROFILE */

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-7">

                                                <div>
                                                    <p className="text-xs font-medium text-[#999] mb-2">
                                                        Organization Name
                                                    </p>

                                                    <p className="text-sm font-medium text-[#424B56]">
                                                        {organization?.orgName || "Not available"}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-xs font-medium text-[#999] mb-2">
                                                        Short Name
                                                    </p>

                                                    <p className="text-sm font-medium text-[#424B56]">
                                                        {organization?.shortName || "Not available"}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-xs font-medium text-[#999] mb-2">
                                                        Email Address
                                                    </p>

                                                    <p className="text-sm font-medium text-[#424B56] break-all">
                                                        {organization?.email || "Not available"}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-xs font-medium text-[#999] mb-2">
                                                        Location
                                                    </p>

                                                    <p className="text-sm font-medium text-[#424B56]">
                                                        {organization?.location
                                                            ? `${organization.location.road}, ${organization.location.city}, ${organization.location.zipCode}`
                                                            : "Not provided"}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-xs font-medium text-[#999] mb-2">
                                                        Website
                                                    </p>

                                                    {organization?.website ? (
                                                        <a
                                                            href={organization.website}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="text-sm font-medium text-[#587795] hover:text-[#B18D58] break-all"
                                                        >
                                                            {organization.website}
                                                        </a>
                                                    ) : (
                                                        <p className="text-sm text-[#424B56]">
                                                            Not provided
                                                        </p>
                                                    )}
                                                </div>

                                                <div>
                                                    <p className="text-xs font-medium text-[#999] mb-2">
                                                        Contact Numbers
                                                    </p>

                                                    <p className="text-sm font-medium text-[#424B56]">
                                                        {organization?.phoneNumbers?.length
                                                            ? organization.phoneNumbers.join(", ")
                                                            : "Not provided"}
                                                    </p>
                                                </div>

                                            </div>
                                        )}
                                    </div>
                                </section>

                                {/* =====================================
                                    PASSWORD UPDATE
                                ===================================== */}

                                <section className="bg-white border border-[#EEEEEA] rounded-xl overflow-hidden">

                                    <div className="px-6 py-5 border-b border-[#E8E7E3]">

                                        <h2 className="text-lg font-semibold text-[#302447]">
                                            Change Password
                                        </h2>

                                        <p className="text-xs text-[#999] mt-1">
                                            Set a new password for your organization account.
                                        </p>
                                    </div>

                                    <div className="p-6 md:p-8">

                                        <div className="flex items-start gap-3 mb-6">

                                            <div className="w-11 h-11 rounded-lg bg-[#EEF1F3] flex items-center justify-center text-[#587795] shrink-0">
                                                <i className="fa-solid fa-lock text-lg" />
                                            </div>

                                            <div>
                                                <p className="text-sm font-semibold text-[#302447]">
                                                    Keep your account secure
                                                </p>

                                                <p className="text-xs text-[#999] mt-1 leading-relaxed">
                                                    Choose a new password with at least 8 characters.
                                                </p>
                                            </div>
                                        </div>

                                        {/* PASSWORD SUCCESS */}

                                        {passwordMessage && (
                                            <div className="mb-5 p-4 rounded-lg bg-[#EAF5EE] border border-[#CDE7D5] text-sm text-[#43815C]">
                                                <i className="fa-solid fa-circle-check mr-2" />
                                                {passwordMessage}
                                            </div>
                                        )}

                                        {/* PASSWORD ERROR */}

                                        {passwordError && (
                                            <div className="mb-5 p-4 rounded-lg bg-[#FCEEEE] border border-[#F2CECE] text-sm text-[#BB625A]">
                                                <i className="fa-solid fa-circle-exclamation mr-2" />
                                                {passwordError}
                                            </div>
                                        )}

                                        <form
                                            onSubmit={handlePasswordUpdate}
                                            className="max-w-xl space-y-4"
                                        >

                                            <div>
                                                <label className="block text-xs font-semibold text-[#777] mb-2">
                                                    New Password
                                                </label>

                                                <input
                                                    type="password"
                                                    required
                                                    minLength={8}
                                                    autoComplete="new-password"
                                                    value={newPassword}
                                                    onChange={e => {
                                                        setNewPassword(e.target.value);
                                                        setPasswordError("");
                                                        setPasswordMessage("");
                                                    }}
                                                    placeholder="Enter your new password"
                                                    className="w-full border border-[#E5E5E0] rounded-lg px-4 py-3 text-sm outline-none focus:border-[#587795] focus:ring-1 focus:ring-[#587795]"
                                                />

                                                <p className="text-[11px] text-[#999] mt-2">
                                                    Minimum 8 characters. You only need to enter it once.
                                                </p>
                                            </div>

                                            <div className="pt-2">

                                                <button
                                                    type="submit"
                                                    disabled={updatingPassword || !newPassword}
                                                    className="px-6 py-2.5 rounded-lg bg-[#587795] hover:bg-[#424B56] text-white text-sm font-semibold transition disabled:opacity-50"
                                                >
                                                    {updatingPassword ? (
                                                        <>
                                                            <i className="fa-solid fa-spinner fa-spin mr-2" />
                                                            Updating Password...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <i className="fa-solid fa-key mr-2" />
                                                            Update Password
                                                        </>
                                                    )}
                                                </button>

                                            </div>

                                        </form>
                                    </div>
                                </section>
                            </div>
                        )}

                        {/* =====================================
                            FOOTER
                        ===================================== */}

                        <footer className="mt-8 text-center">
                            <p className="text-[11px] text-[#B0AAA4]">
                                © {new Date().getFullYear()} ShiGuang. All rights reserved.
                            </p>
                        </footer>

                    </div>
                </main>
            </div>
        </div>
    );
}

export default OrganizationDashboard;
