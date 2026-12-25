
import { useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

function AdminLogin() {
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/api/admin/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Login failed.");
            }

            localStorage.setItem("adminToken", data.token);
            localStorage.setItem("adminUser", JSON.stringify(data.admin));

            navigate("/admin", { replace: true });

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to log in."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#E8E7E3] px-5">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 border border-[#d8d5ce]">

                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold tracking-tight">
                        <span className="text-[#587795]">Shi</span>
                        <span className="text-[#B18D58]">Guang</span>
                    </h1>

                    <p className="text-gray-500 mt-3 text-sm tracking-widest uppercase">
                        Administration Portal
                    </p>

                    <h2 className="text-2xl font-semibold text-[#302447] mt-7">
                        Admin Login
                    </h2>

                    <p className="text-gray-500 text-sm mt-2">
                        Sign in to manage your event platform.
                    </p>
                </div>

                <form onSubmit={handleLogin} className="space-y-5">

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Email Address
                        </label>

                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            placeholder="Enter admin email"
                            className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:border-[#587795] focus:ring-2 focus:ring-[#587795]/20"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Password
                        </label>

                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            placeholder="Enter password"
                            className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:border-[#587795] focus:ring-2 focus:ring-[#587795]/20"
                        />
                    </div>

                    {error && (
                        <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-[#302447] hover:bg-[#42345c] disabled:opacity-60 text-white rounded-lg py-3 font-semibold transition"
                    >
                        {loading ? "Signing in..." : "Sign In"}
                    </button>

                </form>

                <p className="text-center text-xs text-gray-400 mt-8">
                    ShiGuang Event Ticket Management System
                </p>
            </div>
        </div>
    );
}

export default AdminLogin;
