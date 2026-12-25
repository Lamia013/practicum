
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminSidebar from "../../components/admin/AdminSidebar";

const API_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

interface User {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumbers: string[];
    createdAt?: string;
}

interface Pagination {
    currentPage: number;
    totalPages: number;
    totalUsers: number;
    limit: number;
}

function AdminUsers() {
    const navigate = useNavigate();

    const [users, setUsers] = useState<User[]>([]);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState<Pagination | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [form, setForm] = useState({
        firstName: "",
        lastName: "",
        email: "",
        phoneNumbers: ""
    });

    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const getToken = () => localStorage.getItem("adminToken");

    const loadUsers = useCallback(async () => {
        const token = getToken();

        if (!token) {
            navigate("/admin/login", { replace: true });
            return;
        }

        setLoading(true);
        setError("");

        try {
            const params = new URLSearchParams({
                search,
                page: String(page),
                limit: "10"
            });

            const response = await fetch(
                `${API_URL}/api/admin/users?${params}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (response.status === 401 || response.status === 403) {
                localStorage.removeItem("adminToken");
                localStorage.removeItem("adminUser");
                navigate("/admin/login", { replace: true });
                return;
            }

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Could not load users.");
            }

            setUsers(data.users);
            setPagination(data.pagination);

        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Could not load users."
            );
        } finally {
            setLoading(false);
        }
    }, [navigate, page, search]);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            loadUsers();
        }, 300);

        return () => window.clearTimeout(timer);
    }, [loadUsers]);

    const openEditModal = (user: User) => {
        setEditingUser(user);

        setForm({
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            phoneNumbers: user.phoneNumbers?.join(", ") || ""
        });
    };

    const saveUser = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!editingUser) return;

        setSaving(true);
        setError("");
        setMessage("");

        try {
            const phoneNumbers = form.phoneNumbers
                .split(",")
                .map(phone => phone.trim())
                .filter(Boolean);

            const response = await fetch(
                `${API_URL}/api/admin/users/${editingUser._id}`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${getToken()}`
                    },
                    body: JSON.stringify({
                        firstName: form.firstName,
                        lastName: form.lastName,
                        email: form.email,
                        phoneNumbers
                    })
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Could not update user.");
            }

            setEditingUser(null);
            setMessage("User updated successfully.");
            await loadUsers();

        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Could not update user."
            );
        } finally {
            setSaving(false);
        }
    };

    const deleteUser = async (user: User) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete ${user.firstName} ${user.lastName}? Payment and ticket history will be retained.`
        );

        if (!confirmed) return;

        setDeletingId(user._id);
        setError("");
        setMessage("");

        try {
            const response = await fetch(
                `${API_URL}/api/admin/users/${user._id}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${getToken()}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Could not delete user.");
            }

            setMessage("User deleted successfully.");

            // Move back one page if the current page becomes empty.
            if (users.length === 1 && page > 1) {
                setPage(current => current - 1);
            } else {
                await loadUsers();
            }

        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Could not delete user."
            );
        } finally {
            setDeletingId(null);
        }
    };

    const formatDate = (date?: string) => {
        if (!date) return "Unavailable";

        return new Date(date).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    return (
        <div className="min-h-screen flex bg-[#F5F5F2]">

            <AdminSidebar />

            <main className="flex-1 min-w-0">

                {/* Header */}
                <header className="bg-white border-b border-gray-200 px-5 md:px-8 py-5">
                    <h1 className="text-2xl font-bold text-[#302447]">
                        User Management
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">
                        View, search, update, and manage registered users.
                    </p>
                </header>

                <div className="p-5 md:p-8">

                    {/* Messages */}
                    {error && (
                        <div className="bg-red-50 text-red-700 border border-red-200 rounded-lg p-4 mb-5">
                            {error}
                        </div>
                    )}

                    {message && (
                        <div className="bg-green-50 text-green-700 border border-green-200 rounded-lg p-4 mb-5">
                            {message}
                        </div>
                    )}

                    {/* User count and search */}
                    <div className="bg-white border border-gray-200 rounded-xl p-5 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">

                        <div>
                            <p className="text-sm text-gray-500">
                                Registered Users
                            </p>
                            <h2 className="text-3xl font-bold text-[#302447] mt-1">
                                {pagination?.totalUsers ?? 0}
                            </h2>
                        </div>

                        <div className="relative w-full md:w-80">
                            <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

                            <input
                                type="text"
                                value={search}
                                onChange={(e) => {
                                    setSearch(e.target.value);
                                    setPage(1);
                                }}
                                placeholder="Search name or email..."
                                className="w-full border border-gray-300 rounded-lg pl-11 pr-4 py-3 outline-none focus:border-[#587795]"
                            />
                        </div>
                    </div>

                    {/* Users table */}
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">

                        <div className="p-5 border-b border-gray-100">
                            <h3 className="font-semibold text-[#302447]">
                                All Users
                            </h3>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">

                                <thead className="bg-gray-50 text-gray-500">
                                    <tr>
                                        <th className="px-6 py-4">User</th>
                                        <th className="px-6 py-4">Email</th>
                                        <th className="px-6 py-4">Phone</th>
                                        <th className="px-6 py-4">Joined</th>
                                        <th className="px-6 py-4 text-right">Actions</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-gray-100">

                                    {loading ? (
                                        <tr>
                                            <td colSpan={5} className="text-center py-12 text-gray-500">
                                                <i className="fa-solid fa-spinner fa-spin mr-2" />
                                                Loading users...
                                            </td>
                                        </tr>
                                    ) : users.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="text-center py-12 text-gray-400">
                                                No users found.
                                            </td>
                                        </tr>
                                    ) : (
                                        users.map(user => (
                                            <tr key={user._id} className="hover:bg-gray-50">

                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 rounded-full bg-[#E8E7E3] text-[#302447] flex items-center justify-center font-semibold">
                                                            {user.firstName?.charAt(0)}
                                                        </div>

                                                        <div>
                                                            <p className="font-semibold text-[#302447]">
                                                                {user.firstName} {user.lastName}
                                                            </p>
                                                            <p className="text-xs text-gray-400">
                                                                Attendee
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="px-6 py-4 text-gray-600">
                                                    {user.email}
                                                </td>

                                                <td className="px-6 py-4 text-gray-600">
                                                    {user.phoneNumbers?.length
                                                        ? user.phoneNumbers.join(", ")
                                                        : "Not provided"}
                                                </td>

                                                <td className="px-6 py-4 text-gray-500 whitespace-nowrap">
                                                    {formatDate(user.createdAt)}
                                                </td>

                                                <td className="px-6 py-4">
                                                    <div className="flex items-center justify-end gap-2">

                                                        <button
                                                            onClick={() => openEditModal(user)}
                                                            title="Edit user"
                                                            className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100"
                                                        >
                                                            <i className="fa-solid fa-pen" />
                                                        </button>

                                                        <button
                                                            onClick={() => deleteUser(user)}
                                                            disabled={deletingId === user._id}
                                                            title="Delete user"
                                                            className="w-9 h-9 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-50"
                                                        >
                                                            {deletingId === user._id
                                                                ? <i className="fa-solid fa-spinner fa-spin" />
                                                                : <i className="fa-solid fa-trash" />
                                                            }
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
                        <div className="p-5 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3">

                            <p className="text-sm text-gray-500">
                                Page {pagination?.currentPage ?? 1} of {pagination?.totalPages ?? 1}
                                {" "}({pagination?.totalUsers ?? 0} users)
                            </p>

                            <div className="flex gap-2">
                                <button
                                    onClick={() => setPage(current => Math.max(1, current - 1))}
                                    disabled={page <= 1 || loading}
                                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm disabled:opacity-40 hover:bg-gray-50"
                                >
                                    Previous
                                </button>

                                <button
                                    onClick={() => setPage(current => current + 1)}
                                    disabled={!pagination || page >= pagination.totalPages || loading}
                                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm disabled:opacity-40 hover:bg-gray-50"
                                >
                                    Next
                                </button>
                            </div>
                        </div>

                    </div>
                </div>
            </main>

            {/* Edit User Modal */}
            {editingUser && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">

                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6">

                        <div className="flex items-center justify-between mb-6">
                            <div>
                                <h2 className="text-xl font-bold text-[#302447]">
                                    Edit User
                                </h2>
                                <p className="text-sm text-gray-500 mt-1">
                                    Update attendee information.
                                </p>
                            </div>

                            <button
                                onClick={() => setEditingUser(null)}
                                className="text-gray-400 hover:text-gray-700"
                            >
                                <i className="fa-solid fa-xmark text-xl" />
                            </button>
                        </div>

                        <form onSubmit={saveUser} className="space-y-4">

                            <div>
                                <label className="block text-sm text-gray-600 mb-1">
                                    First Name
                                </label>
                                <input
                                    value={form.firstName}
                                    onChange={e => setForm({ ...form, firstName: e.target.value })}
                                    required
                                    className="w-full border rounded-lg px-4 py-3 outline-none focus:border-[#587795]"
                                />
                            </div>

                            <div>
                                <label className="block text-sm text-gray-600 mb-1">
                                    Last Name
                                </label>
                                <input
                                    value={form.lastName}
                                    onChange={e => setForm({ ...form, lastName: e.target.value })}
                                    required
                                    className="w-full border rounded-lg px-4 py-3 outline-none focus:border-[#587795]"
                                />
                            </div>

                            <div>
                                <label className="block text-sm text-gray-600 mb-1">
                                    Email Address
                                </label>
                                <input
                                    type="email"
                                    value={form.email}
                                    onChange={e => setForm({ ...form, email: e.target.value })}
                                    required
                                    className="w-full border rounded-lg px-4 py-3 outline-none focus:border-[#587795]"
                                />
                            </div>

                            <div>
                                <label className="block text-sm text-gray-600 mb-1">
                                    Phone Numbers
                                </label>
                                <input
                                    value={form.phoneNumbers}
                                    onChange={e => setForm({ ...form, phoneNumbers: e.target.value })}
                                    placeholder="Separate multiple numbers with commas"
                                    className="w-full border rounded-lg px-4 py-3 outline-none focus:border-[#587795]"
                                />
                            </div>

                            <div className="flex justify-end gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setEditingUser(null)}
                                    className="px-5 py-3 rounded-lg border border-gray-300 text-gray-600"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-5 py-3 rounded-lg bg-[#302447] text-white hover:bg-[#42345c] disabled:opacity-50"
                                >
                                    {saving ? "Saving..." : "Save Changes"}
                                </button>
                            </div>

                        </form>
                    </div>
                </div>
            )}

        </div>
    );
}

export default AdminUsers;
