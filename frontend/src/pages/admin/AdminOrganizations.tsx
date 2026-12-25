
import { useCallback, useEffect, useState, type FormEvent } from "react";
import AdminSidebar from "../../components/admin/AdminSidebar";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");

interface Organization {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    website?: string;
    phoneNumbers: string[];
    location: {
        city: string;
        road: string;
        zipCode: string;
    };
}

interface OrganizationActivity {
    events: number;
    tickets: number;
    payments: number;
    feedback: number;
}

interface OrganizationForm {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    website: string;
    city: string;
    road: string;
    zipCode: string;
    phoneNumbers: string;
}

const emptyForm: OrganizationForm = {
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    website: "",
    city: "",
    road: "",
    zipCode: "",
    phoneNumbers: "",
};

const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#587795] focus:ring-2 focus:ring-[#587795]/20";

const labelClass = "mb-1.5 block text-sm font-medium text-gray-700";

export default function AdminOrganizations() {
    const [organizations, setOrganizations] = useState<Organization[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalOrganizations, setTotalOrganizations] = useState(0);

    const [showForm, setShowForm] = useState(false);
    const [editingOrganization, setEditingOrganization] =
        useState<Organization | null>(null);
    const [form, setForm] = useState<OrganizationForm>(emptyForm);
    const [saving, setSaving] = useState(false);

    const [selectedOrganization, setSelectedOrganization] =
        useState<Organization | null>(null);
    const [activity, setActivity] = useState<OrganizationActivity | null>(null);
    const [activityLoading, setActivityLoading] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState<Organization | null>(null);
    const [deleting, setDeleting] = useState(false);

    const getHeaders = (): HeadersInit => {
        const token = localStorage.getItem("adminToken");

        return {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        };
    };

    const loadOrganizations = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const params = new URLSearchParams({
                page: String(page),
                limit: "10",
                search: search.trim(),
            });

            const response = await fetch(
                `${API_URL}/api/admin/organizations?${params.toString()}`,
                { headers: getHeaders() }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to load organizations.");
            }

            setOrganizations(data.organizations || []);

            const pagination = data.pagination || {};
            setTotalPages(Math.max(1, pagination.totalPages || 1));
            setTotalOrganizations(
                pagination.totalOrganizations ??
                pagination.total ??
                (data.organizations || []).length
            );
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Something went wrong."
            );
        } finally {
            setLoading(false);
        }
    }, [page, search]);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            loadOrganizations();
        }, 300);

        return () => window.clearTimeout(timer);
    }, [loadOrganizations]);

    const updateField = (field: keyof OrganizationForm, value: string) => {
        setForm((previous) => ({ ...previous, [field]: value }));
    };

    const openCreateForm = () => {
        setEditingOrganization(null);
        setForm(emptyForm);
        setShowForm(true);
        setMessage("");
        setError("");
    };

    const openEditForm = (organization: Organization) => {
        setEditingOrganization(organization);

        setForm({
            firstName: organization.firstName || "",
            lastName: organization.lastName || "",
            email: organization.email || "",
            password: "",
            website: organization.website || "",
            city: organization.location?.city || "",
            road: organization.location?.road || "",
            zipCode: organization.location?.zipCode || "",
            phoneNumbers: (organization.phoneNumbers || []).join(", "),
        });

        setShowForm(true);
        setMessage("");
        setError("");
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSaving(true);
        setError("");
        setMessage("");

        const phoneNumbers = form.phoneNumbers
            .split(",")
            .map((number) => number.trim())
            .filter(Boolean);

        const body: Record<string, unknown> = {
            firstName: form.firstName.trim(),
            lastName: form.lastName.trim(),
            email: form.email.trim().toLowerCase(),
            website: form.website.trim(),
            location: {
                city: form.city.trim(),
                road: form.road.trim(),
                zipCode: form.zipCode.trim(),
            },
            phoneNumbers,
        };

        if (form.password.trim()) {
            body.password = form.password;
        }

        try {
            const isEditing = Boolean(editingOrganization);

            if (!isEditing && form.password.length < 8) {
                throw new Error("Password must contain at least 8 characters.");
            }

            const url = isEditing
                ? `${API_URL}/api/admin/organizations/${editingOrganization!._id}`
                : `${API_URL}/api/admin/organizations`;

            const response = await fetch(url, {
                method: isEditing ? "PATCH" : "POST",
                headers: getHeaders(),
                body: JSON.stringify(body),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to save organization.");
            }

            setShowForm(false);
            setForm(emptyForm);
            setEditingOrganization(null);
            setMessage(
                isEditing
                    ? "Organization updated successfully."
                    : "Organization created successfully."
            );

            await loadOrganizations();
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Something went wrong."
            );
        } finally {
            setSaving(false);
        }
    };

    const viewActivity = async (organization: Organization) => {
        setSelectedOrganization(organization);
        setActivity(null);
        setActivityLoading(true);
        setError("");

        try {
            const response = await fetch(
                `${API_URL}/api/admin/organizations/${organization._id}`,
                { headers: getHeaders() }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to load organization.");
            }

            setSelectedOrganization(data.organization || organization);
            setActivity(data.activity || {
                events: 0,
                tickets: 0,
                payments: 0,
                feedback: 0,
            });
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Unable to load activity."
            );
            setSelectedOrganization(null);
        } finally {
            setActivityLoading(false);
        }
    };

    const deleteOrganization = async () => {
        if (!deleteTarget) return;

        setDeleting(true);
        setError("");
        setMessage("");

        try {
            const response = await fetch(
                `${API_URL}/api/admin/organizations/${deleteTarget._id}`,
                {
                    method: "DELETE",
                    headers: getHeaders(),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to delete organization.");
            }

            setDeleteTarget(null);
            setMessage("Organization deleted successfully.");
            await loadOrganizations();
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Unable to delete organization."
            );
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className="min-h-screen flex bg-[#F5F5F2]">
            <AdminSidebar />

            <main className="min-w-0 flex-1 p-5 md:p-8">
                <div className="mx-auto max-w-7xl">
                    <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div>
                            <p className="mb-1 text-sm text-gray-500">
                                Administration / Organizations
                            </p>
                            <h1 className="text-2xl font-bold text-[#302447] md:text-3xl">
                                Organization Management
                            </h1>
                            <p className="mt-1 text-sm text-gray-500">
                                Manage registered event organizers.
                            </p>
                        </div>

                        <button
                            onClick={openCreateForm}
                            className="rounded-lg bg-[#302447] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#424B56]"
                        >
                            + Add Organization
                        </button>
                    </div>

                    {message && (
                        <div className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                            {message}
                        </div>
                    )}

                    {error && (
                        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                            <p className="text-sm text-gray-500">
                                Total Organizations
                            </p>
                            <p className="mt-2 text-3xl font-bold text-[#302447]">
                                {totalOrganizations}
                            </p>
                        </div>

                        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                            <p className="text-sm text-gray-500">
                                Organizations on This Page
                            </p>
                            <p className="mt-2 text-3xl font-bold text-[#587795]">
                                {organizations.length}
                            </p>
                        </div>
                    </div>

                    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                        <div className="flex flex-col gap-4 border-b border-gray-200 p-5 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h2 className="font-semibold text-[#302447]">
                                    Registered Organizations
                                </h2>
                                <p className="mt-1 text-xs text-gray-500">
                                    Search and manage organizer accounts.
                                </p>
                            </div>

                            <input
                                type="search"
                                value={search}
                                onChange={(event) => {
                                    setSearch(event.target.value);
                                    setPage(1);
                                }}
                                placeholder="Search name, email or city..."
                                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-[#587795] sm:max-w-xs"
                            />
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[850px] text-left text-sm">
                                <thead className="bg-[#F5F5F2] text-xs uppercase tracking-wide text-gray-500">
                                    <tr>
                                        <th className="px-5 py-4">Organization</th>
                                        <th className="px-5 py-4">Email</th>
                                        <th className="px-5 py-4">Location</th>
                                        <th className="px-5 py-4">Phone</th>
                                        <th className="px-5 py-4 text-right">Actions</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-gray-100">
                                    {loading ? (
                                        <tr>
                                            <td colSpan={5} className="px-5 py-12 text-center text-gray-500">
                                                Loading organizations...
                                            </td>
                                        </tr>
                                    ) : organizations.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="px-5 py-12 text-center text-gray-500">
                                                No organizations found.
                                            </td>
                                        </tr>
                                    ) : (
                                        organizations.map((organization) => (
                                            <tr key={organization._id} className="transition hover:bg-gray-50">
                                                <td className="px-5 py-4">
                                                    <p className="font-semibold text-[#302447]">
                                                        {organization.firstName} {organization.lastName}
                                                    </p>
                                                    {organization.website && (
                                                        <a
                                                            href={organization.website.startsWith("http") ? organization.website : `https://${organization.website}`}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="mt-1 block text-xs text-[#587795] hover:underline"
                                                        >
                                                            {organization.website}
                                                        </a>
                                                    )}
                                                </td>

                                                <td className="px-5 py-4 text-gray-600">
                                                    {organization.email}
                                                </td>

                                                <td className="px-5 py-4 text-gray-600">
                                                    {organization.location?.city || "Not provided"}
                                                </td>

                                                <td className="px-5 py-4 text-gray-600">
                                                    {organization.phoneNumbers?.length
                                                        ? organization.phoneNumbers.join(", ")
                                                        : "Not provided"}
                                                </td>

                                                <td className="px-5 py-4">
                                                    <div className="flex justify-end gap-2">
                                                        <button
                                                            onClick={() => viewActivity(organization)}
                                                            className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                                        >
                                                            View
                                                        </button>
                                                        <button
                                                            onClick={() => openEditForm(organization)}
                                                            className="rounded-md bg-[#587795]/10 px-3 py-1.5 text-xs font-medium text-[#587795] hover:bg-[#587795]/20"
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            onClick={() => setDeleteTarget(organization)}
                                                            className="rounded-md bg-red-50 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100"
                                                        >
                                                            Delete
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row">
                            <p className="text-xs text-gray-500">
                                Page {page} of {totalPages}
                            </p>

                            <div className="flex gap-2">
                                <button
                                    disabled={page <= 1 || loading}
                                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Previous
                                </button>
                                <button
                                    disabled={page >= totalPages || loading}
                                    onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
                    <div className="my-8 w-full max-w-2xl rounded-xl bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-5">
                            <div>
                                <h2 className="text-xl font-bold text-[#302447]">
                                    {editingOrganization ? "Edit Organization" : "Add Organization"}
                                </h2>
                                <p className="mt-1 text-xs text-gray-500">
                                    Enter the organization account details.
                                </p>
                            </div>
                            <button
                                onClick={() => setShowForm(false)}
                                className="text-2xl text-gray-400 hover:text-gray-700"
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-5 p-6">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className={labelClass}>First Name *</label>
                                    <input
                                        required
                                        className={inputClass}
                                        value={form.firstName}
                                        onChange={(e) => updateField("firstName", e.target.value)}
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Last Name *</label>
                                    <input
                                        required
                                        className={inputClass}
                                        value={form.lastName}
                                        onChange={(e) => updateField("lastName", e.target.value)}
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Email *</label>
                                    <input
                                        required
                                        type="email"
                                        className={inputClass}
                                        value={form.email}
                                        onChange={(e) => updateField("email", e.target.value)}
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>
                                        Password {editingOrganization ? "(leave blank to keep current)" : "*"}
                                    </label>
                                    <input
                                        required={!editingOrganization}
                                        type="password"
                                        minLength={8}
                                        className={inputClass}
                                        value={form.password}
                                        onChange={(e) => updateField("password", e.target.value)}
                                        placeholder={editingOrganization ? "Optional" : "Minimum 8 characters"}
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>City *</label>
                                    <input
                                        required
                                        className={inputClass}
                                        value={form.city}
                                        onChange={(e) => updateField("city", e.target.value)}
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Road / Street *</label>
                                    <input
                                        required
                                        className={inputClass}
                                        value={form.road}
                                        onChange={(e) => updateField("road", e.target.value)}
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>ZIP Code *</label>
                                    <input
                                        required
                                        className={inputClass}
                                        value={form.zipCode}
                                        onChange={(e) => updateField("zipCode", e.target.value)}
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Website</label>
                                    <input
                                        className={inputClass}
                                        value={form.website}
                                        onChange={(e) => updateField("website", e.target.value)}
                                        placeholder="www.example.com"
                                    />
                                </div>

                                <div className="sm:col-span-2">
                                    <label className={labelClass}>
                                        Phone Numbers
                                    </label>
                                    <input
                                        className={inputClass}
                                        value={form.phoneNumbers}
                                        onChange={(e) => updateField("phoneNumbers", e.target.value)}
                                        placeholder="017XXXXXXXX, 018XXXXXXXX"
                                    />
                                    <p className="mt-1 text-xs text-gray-400">
                                        Separate multiple phone numbers with commas.
                                    </p>
                                </div>
                            </div>

                            {error && (
                                <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                                    {error}
                                </p>
                            )}

                            <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowForm(false)}
                                    className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="rounded-lg bg-[#302447] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#424B56] disabled:opacity-50"
                                >
                                    {saving ? "Saving..." : editingOrganization ? "Save Changes" : "Create Organization"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {selectedOrganization && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-5">
                            <div>
                                <h2 className="text-xl font-bold text-[#302447]">
                                    Organization Details
                                </h2>
                                <p className="mt-1 text-xs text-gray-500">
                                    Account information and activity.
                                </p>
                            </div>
                            <button
                                onClick={() => {
                                    setSelectedOrganization(null);
                                    setActivity(null);
                                }}
                                className="text-2xl text-gray-400 hover:text-gray-700"
                            >
                                ×
                            </button>
                        </div>

                        <div className="space-y-4 p-6">
                            <div>
                                <p className="text-xs text-gray-500">Organization</p>
                                <p className="font-semibold text-[#302447]">
                                    {selectedOrganization.firstName} {selectedOrganization.lastName}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs text-gray-500">Email</p>
                                <p className="text-sm text-gray-700">{selectedOrganization.email}</p>
                            </div>

                            <div>
                                <p className="text-xs text-gray-500">Address</p>
                                <p className="text-sm text-gray-700">
                                    {selectedOrganization.location?.road},{" "}
                                    {selectedOrganization.location?.city},{" "}
                                    {selectedOrganization.location?.zipCode}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs text-gray-500">Phone Numbers</p>
                                <p className="text-sm text-gray-700">
                                    {selectedOrganization.phoneNumbers?.join(", ") || "Not provided"}
                                </p>
                            </div>

                            <div className="border-t border-gray-200 pt-4">
                                <h3 className="mb-3 font-semibold text-[#302447]">
                                    Activity Summary
                                </h3>

                                {activityLoading ? (
                                    <p className="text-sm text-gray-500">Loading activity...</p>
                                ) : activity ? (
                                    <div className="grid grid-cols-2 gap-3">
                                        {[
                                            ["Events", activity.events],
                                            ["Tickets", activity.tickets],
                                            ["Payments", activity.payments],
                                            ["Feedback", activity.feedback],
                                        ].map(([label, value]) => (
                                            <div key={label} className="rounded-lg bg-[#F5F5F2] p-4">
                                                <p className="text-xs text-gray-500">{label}</p>
                                                <p className="mt-1 text-2xl font-bold text-[#302447]">
                                                    {value}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-sm text-gray-500">
                                        Activity information is unavailable.
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="flex justify-end border-t border-gray-200 px-6 py-4">
                            <button
                                onClick={() => {
                                    setSelectedOrganization(null);
                                    setActivity(null);
                                }}
                                className="rounded-lg bg-[#302447] px-5 py-2 text-sm font-medium text-white hover:bg-[#424B56]"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {deleteTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
                        <h2 className="text-lg font-bold text-[#302447]">
                            Delete Organization?
                        </h2>

                        <p className="mt-3 text-sm leading-6 text-gray-600">
                            Are you sure you want to delete{" "}
                            <strong>
                                {deleteTarget.firstName} {deleteTarget.lastName}
                            </strong>
                            ? This action cannot be undone. Organizations with linked
                            events, tickets, payments, or feedback cannot be deleted.
                        </p>

                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                onClick={() => setDeleteTarget(null)}
                                disabled={deleting}
                                className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={deleteOrganization}
                                disabled={deleting}
                                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                            >
                                {deleting ? "Deleting..." : "Delete"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
