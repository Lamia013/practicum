import { useState } from "react";
import { useNavigate } from "react-router-dom";

interface User {
    name?: string;
    firstName?: string;
    lastName?: string;
    email: string;
}

function Authentication() {
    const navigate = useNavigate();
    const [isLogin, setIsLogin] = useState(true);

    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        password: ""
    });

    const [message, setMessage] = useState("");
    const [user, setUser] = useState<User | null>(null);

    const [loading, setLoading] = useState(false);

    // Handle input changes
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    // Handle form submission
    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setMessage("");
        setLoading(true);

        const endpoint = isLogin ? "login" : "register";

        const requestData = isLogin
            ? {
                email: formData.email,
                password: formData.password
            }
            : {
                firstName: formData.firstName,
                lastName: formData.lastName,
                email: formData.email,
                password: formData.password
            };

        try {
            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/api/auth/${endpoint}`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(requestData)
                }
            );

            const data = await response.json();

            if (!response.ok) {
                setMessage(data.message || "Something went wrong.");
                return;
            }

            if (isLogin) {
                if (!data.token) {
                    setMessage("Login failed: server did not return an authentication token.");
                    return;
                }

                localStorage.setItem("token", data.token);

                setUser(data.user);

                window.dispatchEvent(new Event("authChanged"));

                setMessage(data.message || "Login successful.");

                navigate("/profile");
            }
            else {
                setMessage(data.message || "Account created successfully.");

                setFormData({
                    firstName: "",
                    lastName: "",
                    email: "",
                    password: ""
                });
            }

        } catch (error) {
            setMessage("Cannot connect to the server.");
        } finally {
            setLoading(false);
        }
    };

    // Handle logout
    const logout = () => {
        localStorage.removeItem("token");
        setUser(null);
        setMessage("You have logged out.");

        window.dispatchEvent(new Event("authChanged"));
    };


    // Login and registration view
    return (
        <div className="min-h-screen bg-[#FDFDFC] flex items-center justify-center px-5 py-12">

            <div className="w-full max-w-md">

                {/* FORM CARD */}
                <div className="bg-white border border-[#E8E7E3] rounded-2xl shadow-sm overflow-hidden">

                    {/* HEADER */}
                    <div className="text-center px-7 pt-8 pb-6">

                        <div className="flex justify-center mb-5">
                            <div className="w-14 h-14 bg-[#F5F5F2] rounded-full flex items-center justify-center">
                                <i className={`fa-solid ${isLogin ? "fa-right-to-bracket" : "fa-user-plus"} text-xl text-[#587795]`}></i>
                            </div>
                        </div>

                        <h2 className="text-2xl font-semibold text-[#302447]">
                            {isLogin ? "Welcome Back" : "Create Your Account"}
                        </h2>

                        <p className="text-sm text-[#81788e] mt-2">
                            {isLogin
                                ? "Sign in to continue."
                                : "Join ShiGuang and discover your next experience."}
                        </p>

                        <div className="w-12 h-[2px] bg-[#B18D58] mx-auto mt-5"></div>

                    </div>

                    {/* FORM */}
                    <div className="px-7 pb-8">

                        <form onSubmit={handleSubmit} className="space-y-5">

                            {!isLogin && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                                    <div>
                                        <label className="block text-sm font-medium text-[#424B56] mb-2">
                                            First Name
                                        </label>

                                        <input
                                            type="text"
                                            name="firstName"
                                            placeholder="First name"
                                            value={formData.firstName}
                                            onChange={handleChange}
                                            required
                                            className="w-full px-4 py-3 bg-[#FDFDFC] border border-[#E8E7E3] rounded-lg text-sm text-[#424B56] outline-none focus:border-[#587795] focus:ring-2 focus:ring-[#587795]/10 transition"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-[#424B56] mb-2">
                                            Last Name
                                        </label>

                                        <input
                                            type="text"
                                            name="lastName"
                                            placeholder="Last name"
                                            value={formData.lastName}
                                            onChange={handleChange}
                                            required
                                            className="w-full px-4 py-3 bg-[#FDFDFC] border border-[#E8E7E3] rounded-lg text-sm text-[#424B56] outline-none focus:border-[#587795] focus:ring-2 focus:ring-[#587795]/10 transition"
                                        />
                                    </div>

                                </div>
                            )}

                            {/* EMAIL */}
                            <div>
                                <label className="block text-sm font-medium text-[#424B56] mb-2">
                                    Email Address
                                </label>

                                <div className="relative">
                                    <i className="fa-regular fa-envelope absolute left-4 top-1/2 -translate-y-1/2 text-[#81788e]"></i>

                                    <input
                                        type="email"
                                        name="email"
                                        placeholder="Enter your email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        required
                                        className="w-full pl-11 pr-4 py-3 bg-[#FDFDFC] border border-[#E8E7E3] rounded-lg text-sm text-[#424B56] outline-none focus:border-[#587795] focus:ring-2 focus:ring-[#587795]/10 transition"
                                    />
                                </div>
                            </div>

                            {/* PASSWORD */}
                            <div>
                                <label className="block text-sm font-medium text-[#424B56] mb-2">
                                    Password
                                </label>

                                <div className="relative">
                                    <i className="fa-solid fa-lock absolute left-4 top-1/2 -translate-y-1/2 text-[#81788e]"></i>

                                    <input
                                        type="password"
                                        name="password"
                                        placeholder="Enter your password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        minLength={8}
                                        required
                                        className="w-full pl-11 pr-4 py-3 bg-[#FDFDFC] border border-[#E8E7E3] rounded-lg text-sm text-[#424B56] outline-none focus:border-[#587795] focus:ring-2 focus:ring-[#587795]/10 transition"
                                    />
                                </div>

                                <p className="text-xs text-[#999] mt-2">
                                    Password must be at least 8 characters.
                                </p>
                            </div>

                            {/* SUBMIT BUTTON */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-[#587795] hover:bg-[#486580] disabled:opacity-60 disabled:cursor-not-allowed text-white py-3 rounded-lg text-sm font-medium transition duration-300 shadow-sm"
                            >
                                {loading
                                    ? "Please wait..."
                                    : isLogin
                                        ? "Login"
                                        : "Create Account"
                                }
                                {!loading && (
                                    <i className="fa-solid fa-arrow-right ml-2"></i>
                                )}
                            </button>

                        </form>

                        {/* MESSAGE */}
                        {message && (
                            <div className="mt-5 p-3 rounded-lg bg-[#F5F5F2] border border-[#E8E7E3]">
                                <p className="text-sm text-[#587795] text-center">
                                    {message}
                                </p>
                            </div>
                        )}

                        {/* TOGGLE LOGIN / REGISTER */}
                        <div className="text-center mt-7 pt-5 border-t border-[#E8E7E3]">

                            <p className="text-sm text-[#81788e]">
                                {isLogin
                                    ? "Don't have an account?"
                                    : "Already have an account?"
                                }

                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsLogin(!isLogin);
                                        setMessage("");
                                    }}
                                    className="ml-1 text-[#587795] font-semibold hover:text-[#B18D58] transition"
                                >
                                    {isLogin ? "Register" : "Login"}
                                </button>
                            </p>

                        </div>

                    </div>
                </div>

            </div>
        </div>
    );
}

export default Authentication;