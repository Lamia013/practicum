
import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
    getMyProfile,
    updateMyProfile,
    getMyTickets,
    getMyPayments,
    changeMyPassword
} from "../services/profileService";

import History from "../components/history";

const EVENT_CATEGORIES = [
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

interface ProfileData {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    address: string;
}

interface Booking {
    _id: string;
    event?: {
        title?: string;
        image?: string;
        eventDate?: string;
        venue?: string;
        location?: string;
    };
    ticketType: string;
    seat?: string;
    price: number;
    qrToken?: string;
    status: string;
    date?: string;
    createdAt?: string;
}

interface Payment {
    _id: string;
    booking?: string;
    paymentMethod?: string;
    amount: number;
    status: string;
    paymentDate?: string;
}

interface FavouriteEvent {
    _id: string;
    title: string;
    image?: string;
    ticketTypes?: {
        name: string;
        price: number;
        quantity: number;
    }[];
    eventDate?: string;
    venue?: string;
    location?: string;
}

const emptyProfile: ProfileData = {
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
};

function Profile() {
    const [searchParams, setSearchParams] = useSearchParams();

    const [activeTab, setActiveTab] = useState(
        searchParams.get("tab") || "personal"
    );

    const [favorites, setFavorites] = useState<FavouriteEvent[]>([]);
    const [loadingFavorites, setLoadingFavorites] = useState(false);

    const [profile, setProfile] = useState<ProfileData>(emptyProfile);
    const [interests, setInterests] = useState<string[]>([]);
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [payments, setPayments] = useState<Payment[]>([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [editing, setEditing] = useState(false);
    const [message, setMessage] = useState("");

    // Password states
    const [newPassword, setNewPassword] = useState("");
    const [savingPassword, setSavingPassword] = useState(false);
    const [passwordMessage, setPasswordMessage] = useState("");
    const [passwordMessageType, setPasswordMessageType] = useState<
        "success" | "error" | ""
    >("");

    const handlePasswordChange = async () => {
        setPasswordMessage("");
        setPasswordMessageType("");

        if (!newPassword.trim()) {
            setPasswordMessage("Please enter your new password.");
            setPasswordMessageType("error");
            return;
        }

        if (newPassword.length < 8) {
            setPasswordMessage("Password must be at least 8 characters long.");
            setPasswordMessageType("error");
            return;
        }

        try {
            setSavingPassword(true);

            const response = await changeMyPassword({
                newPassword
            });

            setPasswordMessage(
                response?.message || "Password changed successfully."
            );
            setPasswordMessageType("success");
            setNewPassword("");
        } catch (error) {
            setPasswordMessage(
                error instanceof Error
                    ? error.message
                    : "Unable to change your password."
            );
            setPasswordMessageType("error");
        } finally {
            setSavingPassword(false);
        }
    };

    // Load profile, tickets and payments
    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);

                const [userData, ticketData, paymentData] =
                    await Promise.all([
                        getMyProfile(),
                        getMyTickets(),
                        getMyPayments(),
                    ]);

                if (userData?.user) {
                    const user = userData.user;

                    setProfile({
                        firstName: user.firstName || "",
                        lastName: user.lastName || "",
                        email: user.email || "",
                        phone: user.phoneNumbers?.[0] || "",
                        address: user.address || "",
                    });
                    setInterests(Array.isArray(user.interests) ? user.interests : []);
                }

                setBookings(ticketData?.tickets || []);
                setPayments(paymentData?.payments || []);
            } catch (error) {
                console.error("Failed to load profile:", error);
                setMessage("Unable to load your account information.");
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, []);

    // Load favourite events from MongoDB
    useEffect(() => {
        if (activeTab !== "favorites") return;

        const loadFavorites = async () => {
            const token = localStorage.getItem("token");

            if (!token) return;

            try {
                setLoadingFavorites(true);

                const API_URL =
                    import.meta.env.VITE_API_URL || "http://localhost:5000";

                const response = await fetch(
                    `${API_URL}/api/profile/favorites`,
                    {
                        method: "GET",
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                        cache: "no-store",
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Could not load favourite events."
                    );
                }

                setFavorites(data.favorites || []);
            } catch (error) {
                console.error("Failed to load favourites:", error);
                setMessage("Unable to load your favourite events.");
            } finally {
                setLoadingFavorites(false);
            }
        };

        loadFavorites();
    }, [activeTab]);

    // Keep tabs synced with URL
    useEffect(() => {
        const tab = searchParams.get("tab") || "personal";

        if (
            ["personal", "bookings", "payments", "favorites", "settings"].includes(tab)
        ) {
            setActiveTab(tab);
        } else {
            setActiveTab("personal");
        }
    }, [searchParams]);

    const changeTab = (tab: string) => {
        setActiveTab(tab);
        setSearchParams({ tab });
        setMessage("");
        setEditing(false);
    };

    // Update form fields
    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;

        setProfile((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    // Save profile
    const handleSave = async () => {
        try {
            setSaving(true);
            setMessage("");

            const response = await updateMyProfile({
                firstName: profile.firstName,
                lastName: profile.lastName,
                email: profile.email,
                phoneNumbers: profile.phone.trim()
                    ? [profile.phone.trim()]
                    : [],
                interests,
            });

            if (response?.user) {
                const user = response.user;

                setProfile((previous) => ({
                    ...previous,
                    firstName: user.firstName || "",
                    lastName: user.lastName || "",
                    email: user.email || "",
                    phone: user.phoneNumbers?.[0] || "",
                }));
                setInterests(Array.isArray(user.interests) ? user.interests : []);
            }

            setEditing(false);
            setMessage("Your profile has been updated successfully.");
        } catch (error) {
            console.error("Profile update failed:", error);
            setMessage("Could not update your profile. Please try again.");
        } finally {
            setSaving(false);
        }
    };

    // Cancel editing and reload saved data
    const handleCancel = async () => {
        try {
            const response = await getMyProfile();

            if (response?.user) {
                const user = response.user;

                setProfile({
                    firstName: user.firstName || "",
                    lastName: user.lastName || "",
                    email: user.email || "",
                    phone: user.phoneNumbers?.[0] || "",
                    address: user.address || "",
                });
                setInterests(Array.isArray(user.interests) ? user.interests : []);
            }
        } catch (error) {
            console.error("Failed to reload profile:", error);
        }

        setEditing(false);
        setMessage("");
    };

    const formatPrice = (price: number) => {
        return `৳${Number(price || 0).toLocaleString("en-BD", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;
    };

    const totalSpent = payments
        .filter((payment) => payment.status === "SUCCESS")
        .reduce((total, payment) => total + Number(payment.amount || 0), 0);

    const successfulPayments = payments.filter(
        (payment) => payment.status === "SUCCESS"
    ).length;

    const initials = `${profile.firstName?.[0] || "U"}${profile.lastName?.[0] || ""
        }`.toUpperCase();

    const displayName =
        `${profile.firstName} ${profile.lastName}`.trim() || "Your Account";

    const handleLogout = () => {
        const confirmed = window.confirm(
            "Are you sure you want to log out?"
        );

        if (confirmed) {
            localStorage.removeItem("token");
            window.location.href = "/";
        }
    };

    const navigation = [
        {
            id: "personal",
            label: "My Profile",
            icon: "fa-user",
        },
        {
            id: "bookings",
            label: "My Tickets",
            icon: "fa-ticket",
        },
        {
            id: "payments",
            label: "Payment History",
            icon: "fa-receipt",
        },
        {
            id: "favorites",
            label: "Favourites",
            icon: "fa-heart",
        },
        {
            id: "settings",
            label: "Settings",
            icon: "fa-sliders",
        },
    ];

    // Loading screen
    if (loading) {
        return (
            <div className="min-h-[70vh] flex flex-col items-center justify-center bg-[#F5F6F6]">
                <div className="w-10 h-10 border-4 border-[#DCE4EA] border-t-[#587795] rounded-full animate-spin" />
                <p className="text-sm text-[#81788E] mt-4">
                    Loading your account...
                </p>
            </div>
        );
    }

    // Remove an event from favourites
    const handleRemoveFavorite = async (eventId: string) => {
        const token = localStorage.getItem("token");

        if (!token) {
            alert("Please log in first.");
            return;
        }

        try {
            const API_URL =
                import.meta.env.VITE_API_URL || "http://localhost:5000";

            const response = await fetch(
                `${API_URL}/api/profile/favorites/${eventId}`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                    cache: "no-store",
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Could not update favourite."
                );
            }

            if (!data.isFavorite) {
                setFavorites((previous) =>
                    previous.filter((event) => event._id !== eventId)
                );
            }
        } catch (error) {
            console.error("Remove favourite error:", error);

            alert(
                error instanceof Error
                    ? error.message
                    : "Something went wrong."
            );
        }
    };

    return (
        <div className="bg-[#F4F5F5] text-[#424B56] border-t-2 border-[#E8E7E3] -mb-8">

            <div className="w-full flex flex-col lg:flex-row">

                {/* LEFT SIDEBAR */}
                <aside className="w-full lg:w-[235px] xl:w-[255px] shrink-0 bg-white border-r border-[#E8E7E3]">

                    <div className="px-5 pt-8 pb-5">

                        {/* User avatar */}
                        <div className="flex flex-col items-center text-center">

                            <div className="w-[76px] h-[76px] rounded-full bg-[#EEF1F3] flex items-center justify-center text-[#8B969F] text-4xl">
                                <i className="fa-solid fa-circle-user" />
                            </div>

                            <h2 className="font-semibold text-[#302B43] mt-3 text-base">
                                {displayName}
                            </h2>

                            <p className="text-xs text-[#999] mt-1 break-all">
                                {profile.email}
                            </p>

                            <p className="text-xs text-[#A0A0A0] mt-2">
                                ShiGuang Member
                            </p>
                        </div>

                        {/* Account statistics */}
                        <div className="grid grid-cols-2 gap-2 mt-6">

                            <div className="bg-[#F3F5F5] rounded-lg py-3 px-2 text-center">
                                <div className="flex justify-center items-center gap-2 text-[#B18D58]">
                                    <i className="fa-solid fa-ticket" />
                                    <span className="font-bold text-sm text-[#302B43]">
                                        {bookings.length}
                                    </span>
                                </div>

                                <p className="text-[11px] text-[#888] mt-1">
                                    Bookings
                                </p>
                            </div>

                            <div className="bg-[#F3F5F5] rounded-lg py-3 px-2 text-center">
                                <div className="flex justify-center items-center gap-2 text-[#587795]">
                                    <i className="fa-solid fa-receipt" />
                                    <span className="font-bold text-sm text-[#302B43]">
                                        {successfulPayments}
                                    </span>
                                </div>

                                <p className="text-[11px] text-[#888] mt-1">
                                    Payments
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Sidebar navigation */}
                    <div className="px-3 pb-5">

                        <p className="text-[10px] font-bold tracking-[1.5px] text-[#AAA] uppercase px-3 mb-2">
                            Account
                        </p>

                        <div className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0">
                            {navigation.map((item) => (
                                <button
                                    key={item.id}
                                    onClick={() => changeTab(item.id)}
                                    className={`shrink-0 w-full flex items-center gap-3 px-3 py-3 rounded-md text-left text-sm transition-all ${activeTab === item.id
                                        ? "bg-[#EEF1F1] text-[#587795] font-semibold"
                                        : "text-[#424B56] hover:bg-[#F7F8F8]"
                                        }`}
                                >
                                    <i className={`fa-solid ${item.icon} w-4 text-center`} />
                                    <span>{item.label}</span>
                                </button>
                            ))}
                        </div>

                        <div className="border-t border-[#EEEEEA] my-5" />

                        <button
                            onClick={() => {
                                window.location.href = "/events";
                            }}
                            className="w-full flex items-center gap-3 px-3 py-3 rounded-md text-sm text-[#424B56] hover:bg-[#F7F8F8] transition"
                        >
                            <i className="fa-solid fa-compass w-4 text-center" />
                            Explore Events
                        </button>

                        <button
                            onClick={handleLogout}
                            className="w-full mt-2 flex items-center gap-3 px-3 py-3 rounded-md text-sm text-[#424B56] hover:bg-[#FCEEEE] hover:text-[#C65F5F] transition"
                        >
                            <i className="fa-solid fa-arrow-right-from-bracket w-4 text-center" />
                            Sign Out
                        </button>
                    </div>
                </aside>

                {/* MAIN CONTENT */}
                <main className="flex-1 min-w-0 px-4 py-6 md:px-7 md:py-8 xl:px-10">

                    {message && (
                        <div className="max-w-6xl mx-auto mb-5 bg-white border border-[#E8E7E3] rounded-lg px-5 py-3 text-sm text-[#587795]">
                            {message}
                        </div>
                    )}

                    {/* PROFILE PAGE */}
                    {activeTab === "personal" && (
                        <div className="max-w-6xl mx-auto">

                            <div className="bg-white rounded-xl border border-[#EEEEEA] overflow-hidden">

                                <div className="px-6 py-5 border-b border-[#E8E7E3] flex items-center justify-between">
                                    <div>
                                        <h1 className="text-lg font-semibold text-[#302B43]">
                                            My Profile
                                        </h1>

                                        <p className="text-xs text-[#999] mt-1">
                                            Manage your account information
                                        </p>
                                    </div>

                                    {!editing && (
                                        <button
                                            onClick={() => {
                                                setEditing(true);
                                                setMessage("");
                                            }}
                                            className="flex items-center gap-2 text-sm font-medium text-[#587795] hover:text-[#B18D58] transition"
                                        >
                                            <i className="fa-solid fa-pen" />
                                            Edit Profile
                                        </button>
                                    )}
                                </div>

                                <div className="p-6 md:p-8 space-y-6">

                                    {/* First name */}
                                    <div>
                                        <label className="block text-xs font-medium text-[#777] mb-3">
                                            First Name
                                        </label>

                                        <input
                                            name="firstName"
                                            value={profile.firstName}
                                            onChange={handleChange}
                                            disabled={!editing}
                                            placeholder="Enter your first name"
                                            className="w-full border-b border-[#DADADA] pb-3 text-sm text-[#424B56] outline-none bg-transparent focus:border-[#587795] disabled:text-[#777] transition"
                                        />
                                    </div>

                                    {/* Last name */}
                                    <div>
                                        <label className="block text-xs font-medium text-[#777] mb-3">
                                            Last Name
                                        </label>

                                        <input
                                            name="lastName"
                                            value={profile.lastName}
                                            onChange={handleChange}
                                            disabled={!editing}
                                            placeholder="Enter your last name"
                                            className="w-full border-b border-[#DADADA] pb-3 text-sm text-[#424B56] outline-none bg-transparent focus:border-[#587795] disabled:text-[#777] transition"
                                        />
                                    </div>

                                    {/* Email */}
                                    <div>
                                        <label className="block text-xs font-medium text-[#777] mb-3">
                                            Email Address
                                        </label>

                                        <input
                                            name="email"
                                            type="email"
                                            value={profile.email}
                                            onChange={handleChange}
                                            disabled={!editing}
                                            className="w-full border-b border-[#DADADA] pb-3 text-sm text-[#424B56] outline-none bg-transparent focus:border-[#587795] disabled:text-[#777] transition"
                                        />
                                    </div>

                                    {/* Phone */}
                                    <div>
                                        <label className="block text-xs font-medium text-[#777] mb-3">
                                            Phone Number
                                        </label>

                                        <input
                                            name="phone"
                                            value={profile.phone}
                                            onChange={handleChange}
                                            disabled={!editing}
                                            placeholder="Enter your phone number"
                                            className="w-full border-b border-[#DADADA] pb-3 text-sm text-[#424B56] outline-none bg-transparent focus:border-[#587795] disabled:text-[#777] transition"
                                        />
                                    </div>

                                    {/* Event interests */}
                                    <div className="pt-2">
                                        <div className="mb-3">
                                            <label className="block text-xs font-medium text-[#777]">
                                                Event Interests
                                            </label>
                                            <p className="text-xs text-[#999] mt-1">
                                                Choose the types of events you enjoy. These help personalise your recommendations.
                                            </p>
                                        </div>

                                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                            {EVENT_CATEGORIES.map((category) => {
                                                const selected = interests.includes(category);

                                                return (
                                                    <label
                                                        key={category}
                                                        className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm transition ${
                                                            selected
                                                                ? "border-[#587795] bg-[#EEF2F5] text-[#425F7B]"
                                                                : "border-[#E8E7E3] text-[#777]"
                                                        } ${editing ? "cursor-pointer hover:border-[#587795]" : "cursor-default opacity-80"}`}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={selected}
                                                            disabled={!editing}
                                                            onChange={() => {
                                                                setInterests((previous) =>
                                                                    selected
                                                                        ? previous.filter((item) => item !== category)
                                                                        : [...previous, category]
                                                                );
                                                            }}
                                                            className="accent-[#587795]"
                                                        />
                                                        <span>{category}</span>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {editing && (
                                        <div className="flex flex-wrap gap-3 pt-3">
                                            <button
                                                onClick={handleSave}
                                                disabled={saving}
                                                className="bg-[#587795] hover:bg-[#466580] text-white px-7 py-3 rounded-md text-sm font-medium transition disabled:opacity-60"
                                            >
                                                {saving ? "Saving..." : "Save Changes"}
                                            </button>

                                            <button
                                                onClick={handleCancel}
                                                disabled={saving}
                                                className="bg-[#F1F2F2] hover:bg-[#E8E9E9] text-[#555] px-7 py-3 rounded-md text-sm font-medium transition"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    )}

                                    {!editing && (
                                        <p className="text-[11px] text-[#AAA] pt-2">
                                            Select Edit Profile to update your account details.
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* TICKETS */}
                    {activeTab === "bookings" && (
                        <div className="max-w-6xl mx-auto bg-white rounded-xl border border-[#EEEEEA] overflow-hidden">

                            <div className="px-6 py-5 border-b border-[#E8E7E3]">
                                <h1 className="text-lg font-semibold text-[#302B43]">
                                    My Tickets
                                </h1>
                                <p className="text-xs text-[#999] mt-1">
                                    View your event bookings and tickets
                                </p>
                            </div>

                            <div className="p-5 md:p-7">
                                {bookings.length > 0 ? (
                                    <History
                                        bookings={bookings}
                                        formatPrice={formatPrice}
                                    />
                                ) : (
                                    <div className="text-center py-16">
                                        <i className="fa-solid fa-ticket text-4xl text-[#B7C5D0]" />
                                        <h3 className="font-semibold text-[#302B43] mt-4">
                                            No tickets yet
                                        </h3>
                                        <p className="text-sm text-[#999] mt-2">
                                            Your event bookings will appear here.
                                        </p>
                                        <button
                                            onClick={() => {
                                                window.location.href = "/events";
                                            }}
                                            className="mt-5 bg-[#587795] text-white px-6 py-3 rounded-md text-sm hover:bg-[#466580] transition"
                                        >
                                            Explore Events
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* PAYMENT HISTORY */}
                    {activeTab === "payments" && (
                        <div className="max-w-6xl mx-auto bg-white rounded-xl border border-[#EEEEEA] overflow-hidden">

                            <div className="px-6 py-5 border-b border-[#E8E7E3]">
                                <h1 className="text-lg font-semibold text-[#302B43]">
                                    Payment History
                                </h1>
                                <p className="text-xs text-[#999] mt-1">
                                    Review your previous transactions
                                </p>
                            </div>

                            <div className="p-5 md:p-7">
                                {payments.length > 0 ? (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm text-left">
                                            <thead>
                                                <tr className="text-xs text-[#999] border-b border-[#EEEEEA]">
                                                    <th className="py-4 pr-4 font-medium">Transaction</th>
                                                    <th className="py-4 px-4 font-medium">Method</th>
                                                    <th className="py-4 px-4 font-medium">Date</th>
                                                    <th className="py-4 px-4 font-medium">Amount</th>
                                                    <th className="py-4 pl-4 font-medium">Status</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {payments.map((payment) => {
                                                    const success = payment.status === "SUCCESS";
                                                    const pending = payment.status === "PENDING";

                                                    return (
                                                        <tr
                                                            key={payment._id}
                                                            className="border-b border-[#F0F0ED] last:border-0"
                                                        >
                                                            <td className="py-5 pr-4">
                                                                <p className="font-medium text-[#424B56]">
                                                                    {payment._id.slice(-8)}
                                                                </p>
                                                            </td>

                                                            <td className="py-5 px-4 text-[#777]">
                                                                {payment.paymentMethod || "Online"}
                                                            </td>

                                                            <td className="py-5 px-4 text-[#777] whitespace-nowrap">
                                                                {payment.paymentDate
                                                                    ? new Date(payment.paymentDate).toLocaleDateString("en-GB")
                                                                    : "N/A"}
                                                            </td>

                                                            <td className="py-5 px-4 font-semibold text-[#424B56] whitespace-nowrap">
                                                                {formatPrice(payment.amount)}
                                                            </td>

                                                            <td className="py-5 pl-4">
                                                                <span className={`text-[10px] font-semibold px-3 py-1.5 rounded-full ${success
                                                                    ? "bg-[#E4F2E9] text-[#43815C]"
                                                                    : pending
                                                                        ? "bg-[#FBF2D9] text-[#A27D31]"
                                                                        : "bg-[#FBE7E5] text-[#BB625A]"
                                                                    }`}>
                                                                    {payment.status}
                                                                </span>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <div className="text-center py-16">
                                        <i className="fa-solid fa-receipt text-4xl text-[#B7C5D0]" />
                                        <h3 className="font-semibold text-[#302B43] mt-4">
                                            No payment records
                                        </h3>
                                        <p className="text-sm text-[#999] mt-2">
                                            Your transactions will appear here.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* FAVOURITES */}
                    {activeTab === "favorites" && (
                        <div className="max-w-6xl mx-auto bg-white rounded-xl border border-[#EEEEEA] overflow-hidden">

                            <div className="px-6 py-5 border-b border-[#E8E7E3]">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h1 className="text-lg font-semibold text-[#302B43]">
                                            Favourite Events
                                        </h1>

                                        <p className="text-xs text-[#999] mt-1">
                                            Events you have saved for later
                                        </p>
                                    </div>

                                    <span className="text-xs bg-[#EEF1F3] text-[#587795] px-3 py-2 rounded-full">
                                        {favorites.length} Saved
                                    </span>
                                </div>
                            </div>

                            <div className="p-5 md:p-7">

                                {loadingFavorites ? (
                                    <div className="text-center py-16">
                                        <div className="w-9 h-9 border-4 border-[#DCE4EA] border-t-[#587795] rounded-full animate-spin mx-auto" />

                                        <p className="text-sm text-[#999] mt-4">
                                            Loading your favourite events...
                                        </p>
                                    </div>
                                ) : favorites.length > 0 ? (

                                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                                        {favorites.map((event) => {
                                            const cheapestPrice = event.ticketTypes?.length
                                                ? Math.min(
                                                    ...event.ticketTypes
                                                        .filter((ticket) => ticket.quantity > 0)
                                                        .map((ticket) => Number(ticket.price))
                                                )
                                                : null;

                                            return (
                                                <div
                                                    key={event._id}
                                                    className="group relative bg-white border border-[#EEEEEA] rounded-xl overflow-hidden hover:shadow-lg transition duration-300"
                                                >

                                                    <Link to={`/event/${event._id}`}>
                                                        <div className="h-52 overflow-hidden bg-[#F3F5F5]">
                                                            <img
                                                                src={
                                                                    event.image ||
                                                                    "/assets/default-event.jpg"
                                                                }
                                                                alt={event.title}
                                                                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                                                            />
                                                        </div>
                                                    </Link>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleRemoveFavorite(event._id)
                                                        }
                                                        title="Remove from favourites"
                                                        aria-label="Remove from favourites"
                                                        className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/50 text-red-400 flex items-center justify-center hover:bg-white hover:text-red-500 transition"
                                                    >
                                                        <i className="fa-solid fa-heart" />
                                                    </button>

                                                    <div className="p-4">

                                                        <Link to={`/event/${event._id}`}>
                                                            <h3 className="font-semibold text-[#302B43] text-base hover:text-[#587795] transition line-clamp-2">
                                                                {event.title}
                                                            </h3>
                                                        </Link>

                                                        {event.eventDate && (
                                                            <p className="text-xs text-[#999] mt-3">
                                                                <i className="fa-regular fa-calendar mr-2 text-[#B18D58]" />

                                                                {new Date(
                                                                    event.eventDate
                                                                ).toLocaleDateString("en-GB", {
                                                                    day: "numeric",
                                                                    month: "short",
                                                                    year: "numeric",
                                                                })}
                                                            </p>
                                                        )}

                                                        {(event.venue || event.location) && (
                                                            <p className="text-xs text-[#999] mt-2">
                                                                <i className="fa-solid fa-location-dot mr-2 text-[#B18D58]" />

                                                                {event.venue || event.location}
                                                            </p>
                                                        )}

                                                        <div className="flex items-center justify-between mt-5 pt-4 border-t border-[#EEEEEA]">

                                                            <p className="text-sm font-semibold text-[#302B43]">
                                                                {cheapestPrice !== null && Number.isFinite(cheapestPrice)
                                                                    ? (
                                                                        <>
                                                                            ৳{cheapestPrice.toLocaleString("en-BD")}
                                                                            <span className="text-[10px] text-[#999] font-normal">
                                                                                {" "}onwards
                                                                            </span>
                                                                        </>
                                                                    )
                                                                    : "Sold Out"}
                                                            </p>

                                                            <Link
                                                                to={`/event/${event._id}`}
                                                                className="text-xs font-medium text-[#587795] hover:text-[#B18D58] transition"
                                                            >
                                                                View Event
                                                                <i className="fa-solid fa-arrow-right ml-2" />
                                                            </Link>

                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}

                                    </div>

                                ) : (

                                    <div className="text-center py-16 px-5">

                                        <i className="fa-regular fa-heart text-4xl text-[#B7C5D0]" />

                                        <h3 className="font-semibold text-[#302B43] mt-4">
                                            No favourite events yet
                                        </h3>

                                        <p className="text-sm text-[#999] mt-2">
                                            Save events using the heart icon to find them here later.
                                        </p>

                                        <Link
                                            to="/events"
                                            className="inline-block mt-5 bg-[#587795] text-white px-6 py-3 rounded-md text-sm hover:bg-[#466580] transition"
                                        >
                                            Browse Events
                                        </Link>

                                    </div>
                                )}

                            </div>
                        </div>
                    )}

                    {/* SETTINGS */}
                    {activeTab === "settings" && (
                        <div className="max-w-6xl mx-auto bg-white rounded-xl border border-[#EEEEEA] overflow-hidden">

                            <div className="px-6 py-5 border-b border-[#E8E7E3]">
                                <h1 className="text-lg font-semibold text-[#302B43]">
                                    Account Settings
                                </h1>

                                <p className="text-xs text-[#999] mt-1">
                                    Manage your account security
                                </p>
                            </div>

                            <div className="p-6 md:p-8">

                                {/* Change Password */}
                                <div className="flex items-start gap-4">
                                    <div className="w-11 h-11 shrink-0 rounded-lg bg-[#EEF1F3] text-[#587795] flex items-center justify-center">
                                        <i className="fa-solid fa-lock" />
                                    </div>

                                    <div>
                                        <h3 className="font-semibold text-[#302B43]">
                                            Change Password
                                        </h3>

                                        <p className="text-sm text-[#999] mt-1">
                                            Update your password to keep your account secure.
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-7 max-w-xl space-y-5">

                                    <div>
                                        <label className="block text-xs font-medium text-[#777] mb-2">
                                            New Password
                                        </label>

                                        <input
                                            type="password"
                                            autoComplete="new-password"
                                            value={newPassword}
                                            onChange={(e) => {
                                                setNewPassword(e.target.value);
                                                setPasswordMessage("");
                                                setPasswordMessageType("");
                                            }}
                                            placeholder="Enter your new password"
                                            className="w-full border border-[#E3E3E0] rounded-md px-4 py-3 text-sm text-[#424B56] outline-none focus:border-[#587795] transition"
                                        />

                                        <p className="text-[11px] text-[#AAA] mt-2">
                                            Password must contain at least 8 characters.
                                        </p>
                                    </div>

                                    {passwordMessage && (
                                        <div
                                            className={`rounded-md px-4 py-3 text-sm ${passwordMessageType === "success"
                                                ? "bg-[#EAF4ED] text-[#43815C]"
                                                : "bg-[#FBEDEC] text-[#BB625A]"
                                                }`}
                                        >
                                            <i
                                                className={`fa-solid ${passwordMessageType === "success"
                                                    ? "fa-circle-check"
                                                    : "fa-circle-exclamation"
                                                    } mr-2`}
                                            />

                                            {passwordMessage}
                                        </div>
                                    )}

                                    <button
                                        type="button"
                                        onClick={handlePasswordChange}
                                        disabled={savingPassword}
                                        className="bg-[#587795] hover:bg-[#466580] text-white px-7 py-3 rounded-md text-sm font-medium transition disabled:opacity-60"
                                    >
                                        {savingPassword ? "Updating..." : "Update Password"}
                                    </button>
                                </div>

                                <div className="border-t border-[#EEEEEA] my-8" />

                                {/* Sign Out */}
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">

                                    <div className="flex items-start gap-4">
                                        <div className="w-11 h-11 shrink-0 rounded-lg bg-[#F9ECEB] text-[#C46B65] flex items-center justify-center">
                                            <i className="fa-solid fa-right-from-bracket" />
                                        </div>

                                        <div>
                                            <h3 className="font-semibold text-[#302B43]">
                                                Sign Out
                                            </h3>

                                            <p className="text-sm text-[#999] mt-1">
                                                Log out from your ShiGuang account.
                                            </p>
                                        </div>
                                    </div>

                                    <button
                                        onClick={handleLogout}
                                        className="bg-[#F9ECEB] hover:bg-[#F4DEDC] text-[#B75E58] px-6 py-3 rounded-md text-sm font-medium transition"
                                    >
                                        Sign Out
                                    </button>
                                </div>

                            </div>
                        </div>
                    )}

                    <div className="max-w-6xl mx-auto mt-8 text-center">
                        <p className="text-[11px] text-[#B0AAA4]">
                            © 2026 ShiGuang. All rights reserved.
                        </p>
                    </div>
                </main>
            </div>
        </div>
    );
}

export default Profile;