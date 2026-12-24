import { useEffect, useState } from "react";
import {
    getMyProfile,
    updateMyProfile,
    getMyTickets,
    getMyPayments,
} from "../services/profileService";

interface ProfileData {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    birthDate: string;
    address: string;
}

interface Booking {
    _id: string;
    event: {
        title: string;
        image?: string;
        eventDate?: string;
    };
    ticketType: string;
    quantity: number;
    seats: { id: string }[];
    total: number;
    status: string;
    createdAt: string;
}

interface Payment {
    _id: string;
    booking: string;
    paymentMethod: string;
    amount: number;
    status: string;
    paymentDate: string;
}

const emptyProfile: ProfileData = {
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    birthDate: "",
    address: "",
};

function Profile() {
    const [activeTab, setActiveTab] = useState("personal");
    const [profile, setProfile] = useState<ProfileData>(emptyProfile);
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [payments, setPayments] = useState<Payment[]>([]);

    const [editing, setEditing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        async function loadDashboard() {
            // Load personal information
            try {
                const userData = await getMyProfile();
                setProfile(userData.user);
            } catch (err) {
                setError(err instanceof Error ? err.message : "Failed to load profile.");
            }

            // Load tickets separately
            try {
                const bookingData = await getMyTickets();
                setBookings(bookingData.tickets);
            } catch (err) {
                console.error("Ticket loading error:", err);
            }

            // Load payments separately
            try {
                const paymentData = await getMyPayments();
                setPayments(paymentData.payments);
            } catch (err) {
                console.error("Payment loading error:", err);
            }

            setLoading(false);
        }

        loadDashboard();
    }, []);

    function changeField(
        field: keyof ProfileData,
        value: string
    ) {
        setProfile(prev => ({
            ...prev,
            [field]: value,
        }));
    }

    async function saveProfile(e: React.FormEvent) {
        e.preventDefault();

        if (!profile.firstName.trim() ||
            !profile.lastName.trim() ||
            !profile.email.trim()) {
            setError("Name and email are required.");
            return;
        }

        try {
            setSaving(true);
            setError("");

            const result = await updateMyProfile({
                firstName: profile.firstName,
                lastName: profile.lastName,
                email: profile.email,
                phoneNumbers: (profile.phone || "").trim()
                    ? [(profile.phone || "").trim()]
                    : []
            });

            setProfile({
                ...result.user,
                phone: result.user.phoneNumbers?.[0] || ""
            });
            setEditing(false);

            alert("Profile updated successfully.");
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not update profile."
            );
        } finally {
            setSaving(false);
        }
    }

    function cancelEdit() {
        // Reload the saved database information
        getMyProfile().then(data => {
            setProfile(data.user);
            setEditing(false);
        }).catch(err => {
            setError(err.message);
        });
    }

    function formatPrice(amount: number) {
        return "৳" + Number(amount || 0).toLocaleString(
            "en-BD",
            {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            }
        );
    }

    const totalSpent = payments
        .filter(p => p.status === "SUCCESS")
        .reduce((sum, p) => sum + Number(p.amount || 0), 0);

    function logout() {
        if (!window.confirm("Are you sure you want to log out?")) {
            return;
        }

        localStorage.removeItem("token");
        window.location.href = "/";
    }

    if (loading) {
        return (
            <div className="w-11/12 mx-auto py-20 text-center">
                Loading your dashboard...
            </div>
        );
    }

    const tabs = [
        { id: "personal", label: "Personal Information", icon: "fa-regular fa-user" },
        { id: "bookings", label: "My Bookings", icon: "fa-solid fa-ticket" },
        { id: "payments", label: "Payment History", icon: "fa-regular fa-credit-card" },
        { id: "settings", label: "Account Settings", icon: "fa-solid fa-gear" },
    ];

    return (
        <div className="bg-white text-[#424B56] min-h-screen">

            {/* PAGE HEADER */}
            <div className="w-11/12 mx-auto py-5 border-b border-[#E8E7E3]">
                <h1 className="text-2xl font-semibold text-[#302447]">
                    My Profile
                </h1>

                <p className="text-xs text-[#999999] mt-1">
                    Manage your personal information and bookings.
                </p>
            </div>

            <div className="w-11/12 md:w-10/12 mx-auto my-8 mb-16">

                <div className="grid grid-cols-1 md:grid-cols-[230px_1fr] gap-7">

                    {/* SIDEBAR */}
                    <div className="flex flex-col gap-4">

                        <div className="border border-[#E8E7E3] rounded-lg p-5 text-center">

                            <div className="w-20 h-20 rounded-full bg-[#587795]/10 flex items-center justify-center mx-auto">
                                <i className="fa-regular fa-user text-3xl text-[#587795]"></i>
                            </div>

                            <h2 className="font-semibold text-[#302447] mt-3">
                                {profile.firstName} {profile.lastName}
                            </h2>

                            <p className="text-xs text-[#999999] mt-1 break-all">
                                {profile.email}
                            </p>

                            <span className="inline-block mt-3 bg-[#B18D58]/10 text-[#B18D58] text-[10px] px-3 py-1 rounded-full">
                                Member
                            </span>
                        </div>

                        <div className="border border-[#E8E7E3] rounded-lg p-2">

                            {tabs.map(tab => (
                                <button
                                    key={tab.id}
                                    onClick={() => {
                                        setActiveTab(tab.id);
                                        setEditing(false);
                                        setError("");
                                    }}
                                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-md text-sm text-left transition ${activeTab === tab.id
                                        ? "bg-[#587795]/10 text-[#587795]"
                                        : "hover:bg-[#F5F5F2]"
                                        }`}
                                >
                                    <i className={`${tab.icon} w-4`}></i>
                                    {tab.label}
                                </button>
                            ))}

                            <div className="border-t border-[#E8E7E3] my-2"></div>

                            <button
                                onClick={logout}
                                className="w-full flex items-center gap-3 px-3 py-3 rounded-md text-sm text-left text-red-500 hover:bg-red-50"
                            >
                                <i className="fa-solid fa-right-from-bracket w-4"></i>
                                Log Out
                            </button>

                        </div>
                    </div>

                    {/* MAIN CONTENT */}
                    <div className="min-w-0">

                        {error && (
                            <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-600 text-sm">
                                {error}
                            </div>
                        )}

                        {/* PERSONAL INFORMATION */}
                        {activeTab === "personal" && (
                            <div>

                                <div className="flex justify-between items-center gap-3 mb-5">
                                    <div>
                                        <h2 className="text-lg font-semibold text-[#302447]">
                                            Personal Information
                                        </h2>
                                        <p className="text-xs text-[#999999] mt-1">
                                            View and update your account details.
                                        </p>
                                    </div>

                                    {!editing && (
                                        <button
                                            onClick={() => setEditing(true)}
                                            className="text-xs text-[#587795] border border-[#587795] hover:bg-[#587795] hover:text-white px-4 py-2 rounded-lg"
                                        >
                                            <i className="fa-solid fa-pen mr-1"></i>
                                            Edit Profile
                                        </button>
                                    )}
                                </div>

                                <form
                                    onSubmit={saveProfile}
                                    className="border border-[#E8E7E3] rounded-lg p-5"
                                >

                                    <h3 className="text-sm font-semibold text-[#302447] mb-5">
                                        Basic Details
                                    </h3>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

                                        {[
                                            { label: "First Name", field: "firstName" },
                                            { label: "Last Name", field: "lastName" },
                                            { label: "Email Address", field: "email" },
                                            { label: "Phone Number", field: "phone" },
                                        ].map(item => (
                                            <div key={item.field}>
                                                <label className="text-xs font-medium text-[#777777]">
                                                    {item.label}
                                                </label>

                                                <input
                                                    type={item.field === "email" ? "email" : "text"}
                                                    value={profile[item.field as keyof ProfileData]}
                                                    disabled={!editing}
                                                    onChange={e =>
                                                        changeField(
                                                            item.field as keyof ProfileData,
                                                            e.target.value
                                                        )
                                                    }
                                                    className="w-full mt-2 border border-[#E8E7E3] rounded-lg px-3 py-3 text-sm outline-none disabled:bg-[#F5F5F2] focus:border-[#587795]"
                                                />
                                            </div>
                                        ))}

                                        <div>
                                            <label className="text-xs font-medium text-[#777777]">
                                                Date of Birth
                                            </label>

                                            <input
                                                type="date"
                                                value={profile.birthDate ? profile.birthDate.slice(0, 10) : ""}
                                                disabled={!editing}
                                                onChange={e => changeField("birthDate", e.target.value)}
                                                className="w-full mt-2 border border-[#E8E7E3] rounded-lg px-3 py-3 text-sm outline-none disabled:bg-[#F5F5F2] focus:border-[#587795]"
                                            />
                                        </div>

                                        <div className="sm:col-span-2">
                                            <label className="text-xs font-medium text-[#777777]">
                                                Address
                                            </label>

                                            <textarea
                                                rows={3}
                                                value={profile.address}
                                                disabled={!editing}
                                                onChange={e => changeField("address", e.target.value)}
                                                className="w-full mt-2 border border-[#E8E7E3] rounded-lg px-3 py-3 text-sm outline-none disabled:bg-[#F5F5F2] focus:border-[#587795] resize-none"
                                            />
                                        </div>

                                        {editing && (
                                            <div className="sm:col-span-2 flex justify-end gap-3">

                                                <button
                                                    type="button"
                                                    onClick={cancelEdit}
                                                    className="border border-[#E8E7E3] hover:bg-[#F5F5F2] px-5 py-2.5 rounded-lg text-xs"
                                                >
                                                    Cancel
                                                </button>

                                                <button
                                                    type="submit"
                                                    disabled={saving}
                                                    className="bg-[#587795] hover:bg-[#45647F] text-white px-5 py-2.5 rounded-lg text-xs disabled:opacity-50"
                                                >
                                                    {saving ? "Saving..." : "Save Changes"}
                                                </button>

                                            </div>
                                        )}

                                    </div>
                                </form>

                                {/* ACCOUNT SUMMARY */}
                                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">

                                    <div className="bg-[#F5F5F2] rounded-lg p-5">
                                        <i className="fa-solid fa-ticket text-[#587795] text-xl"></i>
                                        <p className="text-xs text-[#999999] mt-3">
                                            Total Bookings
                                        </p>
                                        <h3 className="text-2xl font-bold text-[#302447] mt-1">
                                            {bookings.length}
                                        </h3>
                                    </div>

                                    <div className="bg-[#F5F5F2] rounded-lg p-5">
                                        <i className="fa-solid fa-wallet text-[#B18D58] text-xl"></i>
                                        <p className="text-xs text-[#999999] mt-3">
                                            Total Spent
                                        </p>
                                        <h3 className="text-2xl font-bold text-[#302447] mt-1">
                                            {formatPrice(totalSpent)}
                                        </h3>
                                    </div>

                                </div>
                            </div>
                        )}

                        {/* MY BOOKINGS */}
                        {activeTab === "bookings" && (
                            <div>
                                <h2 className="text-lg font-semibold text-[#302447]">
                                    My Bookings
                                </h2>

                                <p className="text-xs text-[#999999] mt-1 mb-5">
                                    View your purchased tickets and booking details.
                                </p>

                                {bookings.length === 0 ? (
                                    <div className="border border-[#E8E7E3] rounded-lg p-10 text-center">
                                        <i className="fa-solid fa-ticket text-3xl text-[#D5D5D0]"></i>
                                        <h3 className="font-semibold text-[#302447] mt-4">
                                            No bookings yet
                                        </h3>
                                        <p className="text-xs text-[#999999] mt-2">
                                            Your purchased tickets will appear here.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="flex flex-col gap-4">
                                        {bookings.map(booking => (
                                            <div
                                                key={booking._id}
                                                className="border border-[#E8E7E3] rounded-lg p-4"
                                            >
                                                <h3 className="font-semibold text-sm text-[#302447]">
                                                    {booking.event?.title || "Event"}
                                                </h3>

                                                <p className="text-xs text-[#999999] mt-2">
                                                    Booking ID: {booking._id}
                                                </p>

                                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
                                                    <div>
                                                        <p className="text-[10px] text-[#999999]">Ticket Type</p>
                                                        <p className="text-xs mt-1">{booking.ticketType}</p>
                                                    </div>

                                                    <div>
                                                        <p className="text-[10px] text-[#999999]">Quantity</p>
                                                        <p className="text-xs mt-1">{booking.quantity}</p>
                                                    </div>

                                                    <div>
                                                        <p className="text-[10px] text-[#999999]">Seats</p>
                                                        <p className="text-xs mt-1">
                                                            {booking.seats?.map(s => s.id).join(", ") || "N/A"}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="border-t border-[#E8E7E3] mt-4 pt-3 flex justify-between">
                                                    <div>
                                                        <p className="text-[10px] text-[#999999]">Total Paid</p>
                                                        <p className="text-sm font-bold text-[#587795] mt-1">
                                                            {formatPrice(booking.total)}
                                                        </p>
                                                    </div>

                                                    <span className="text-xs text-green-700">
                                                        {booking.status}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* PAYMENT HISTORY */}
                        {activeTab === "payments" && (
                            <div>
                                <h2 className="text-lg font-semibold text-[#302447]">
                                    Payment History
                                </h2>

                                <p className="text-xs text-[#999999] mt-1 mb-5">
                                    Review your previous transactions.
                                </p>

                                <div className="border border-[#E8E7E3] rounded-lg overflow-x-auto">
                                    <table className="w-full text-left min-w-[550px]">
                                        <thead className="bg-[#F5F5F2] text-xs text-[#777777]">
                                            <tr>
                                                <th className="p-4">Booking ID</th>
                                                <th className="p-4">Payment Method</th>
                                                <th className="p-4">Date</th>
                                                <th className="p-4">Amount</th>
                                                <th className="p-4">Status</th>
                                            </tr>
                                        </thead>

                                        <tbody className="text-xs">
                                            {payments.length === 0 ? (
                                                <tr>
                                                    <td colSpan={5} className="p-10 text-center text-[#999999]">
                                                        No payment records found.
                                                    </td>
                                                </tr>
                                            ) : payments.map(payment => (
                                                <tr key={payment._id} className="border-t border-[#E8E7E3]">
                                                    <td className="p-4 font-medium">
                                                        {payment.booking}
                                                    </td>
                                                    <td className="p-4">
                                                        {payment.paymentMethod}
                                                    </td>
                                                    <td className="p-4">
                                                        {payment.paymentDate
                                                            ? new Date(payment.paymentDate).toLocaleDateString("en-GB")
                                                            : "N/A"}
                                                    </td>
                                                    <td className="p-4 font-semibold">
                                                        {formatPrice(payment.amount)}
                                                    </td>
                                                    <td className="p-4">
                                                        {payment.status}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* ACCOUNT SETTINGS */}
                        {activeTab === "settings" && (
                            <div>
                                <h2 className="text-lg font-semibold text-[#302447]">
                                    Account Settings
                                </h2>

                                <p className="text-xs text-[#999999] mt-1 mb-5">
                                    Manage your account preferences.
                                </p>

                                <div className="border border-[#E8E7E3] rounded-lg p-5">
                                    <div className="flex items-center gap-3 mb-4">
                                        <div className="w-10 h-10 rounded-lg bg-[#587795]/10 flex items-center justify-center">
                                            <i className="fa-solid fa-lock text-[#587795]"></i>
                                        </div>

                                        <div>
                                            <h3 className="text-sm font-semibold text-[#302447]">
                                                Password & Security
                                            </h3>
                                            <p className="text-xs text-[#999999]">
                                                Keep your account secure.
                                            </p>
                                        </div>
                                    </div>

                                    <p className="text-xs text-[#777777]">
                                        Password changes should be connected to your authentication API.
                                    </p>
                                </div>
                            </div>
                        )}

                    </div>
                </div>
            </div>
        </div>
    );
}

export default Profile;