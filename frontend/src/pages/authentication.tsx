
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

type AccountRole = "admin" | "user" | "organization";
type RegistrationType = "user" | "organization";

interface FormData {
    firstName: string;
    lastName: string;
    orgName: string;
    shortName: string;
    email: string;
    password: string;
    city: string;
    road: string;
    zipCode: string;
    website: string;
    phoneNumbers: string;
    interests: string[];
}

interface LoginResponse {
    success: boolean;
    message: string;
    token?: string;
    role?: AccountRole;
    account?: {
        id: string;
        firstName?: string;
        lastName?: string;
        orgName?: string;
        shortName?: string;
        name?: string;
        email: string;
        location?: {
            city: string;
            road: string;
            zipCode: string;
        };
        website?: string;
        phoneNumbers?: string[];
        interests?: string[];
    };
}

const API_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

function Authentication() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const [isLogin, setIsLogin] = useState(true);

    const [registrationType, setRegistrationType] =
        useState<RegistrationType>(
            searchParams.get("type") === "organization"
                ? "organization"
                : "user"
        );

    const [formData, setFormData] = useState<FormData>({
        firstName: "",
        lastName: "",
        orgName: "",
        shortName: "",
        email: "",
        password: "",
        city: "",
        road: "",
        zipCode: "",
        website: "",
        phoneNumbers: "",
        interests: []
    });

    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const [isError, setIsError] = useState(false);

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const toggleInterest = (category: string) => {
        setFormData((previous) => ({
            ...previous,
            interests: previous.interests.includes(category)
                ? previous.interests.filter((item) => item !== category)
                : [...previous.interests, category]
        }));
    };

    const handleSubmit = async (
        e: React.FormEvent<HTMLFormElement>
    ) => {
        e.preventDefault();

        setMessage("");
        setIsError(false);
        setLoading(true);

        let endpoint = "login";
        let requestData: Record<string, unknown> = {
            email: formData.email.trim(),
            password: formData.password
        };

        if (!isLogin) {
            if (registrationType === "organization") {
                endpoint = "organization/register";

                requestData = {
                    orgName: formData.orgName.trim(),
                    shortName: formData.shortName.trim(),
                    email: formData.email.trim(),
                    password: formData.password,
                    location: {
                        city: formData.city.trim(),
                        road: formData.road.trim(),
                        zipCode: formData.zipCode.trim()
                    },
                    website: formData.website.trim(),
                    phoneNumbers: formData.phoneNumbers
                        .split(",")
                        .map((number) => number.trim())
                        .filter(Boolean)
                };
            } else {
                endpoint = "register";

                requestData = {
                    firstName: formData.firstName.trim(),
                    lastName: formData.lastName.trim(),
                    email: formData.email.trim(),
                    password: formData.password,
                    interests: formData.interests
                };
            }
        }

        try {
            const response = await fetch(
                `${API_URL}/api/auth/${endpoint}`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(requestData)
                }
            );

            const data: LoginResponse = await response.json();

            if (!response.ok) {
                setIsError(true);
                setMessage(data.message || "Something went wrong.");
                return;
            }

            // ================= LOGIN =================

            if (isLogin) {
                if (!data.token || !data.role || !data.account) {
                    setIsError(true);
                    setMessage(
                        "Login failed: incomplete authentication response."
                    );
                    return;
                }

                // Clear previous account session
                localStorage.removeItem("token");
                localStorage.removeItem("adminToken");
                localStorage.removeItem("orgToken");

                localStorage.removeItem("user");
                localStorage.removeItem("adminUser");
                localStorage.removeItem("orgUser");

                // Store account details according to role
                switch (data.role) {
                    case "admin":
                        localStorage.setItem("adminToken", data.token);
                        localStorage.setItem(
                            "adminUser",
                            JSON.stringify(data.account)
                        );
                        break;

                    case "user":
                        localStorage.setItem("token", data.token);
                        localStorage.setItem(
                            "user",
                            JSON.stringify(data.account)
                        );
                        break;

                    case "organization":
                        localStorage.setItem("orgToken", data.token);
                        localStorage.setItem(
                            "orgUser",
                            JSON.stringify(data.account)
                        );
                        break;

                    default:
                        setIsError(true);
                        setMessage("Unknown account type.");
                        return;
                }

                window.dispatchEvent(new Event("authChanged"));

                const redirectPaths: Record<AccountRole, string> = {
                    admin: "/admin",
                    user: "/profile",
                    organization: "/organization"
                };

                navigate(redirectPaths[data.role], {
                    replace: true
                });

                return;
            }

            // ================= REGISTRATION SUCCESS =================

            setIsError(false);
            setMessage(
                data.message || "Account created successfully! Please login."
            );

            setFormData({
                firstName: "",
                lastName: "",
                orgName: "",
                shortName: "",
                email: "",
                password: "",
                city: "",
                road: "",
                zipCode: "",
                website: "",
                phoneNumbers: "",
                interests: []
            });

            setIsLogin(true);

        } catch (error) {
            console.error("Authentication error:", error);

            setIsError(true);
            setMessage("Cannot connect to the server.");

        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#FDFDFC] flex items-center justify-center px-5 py-12">

            <div className="w-full max-w-md">

                <div className="bg-white border border-[#E8E7E3] rounded-2xl shadow-sm overflow-hidden">

                    {/* HEADER */}
                    <div className="text-center px-7 pt-8 pb-6">

                        <div className="flex justify-center mb-5">
                            <div className="w-14 h-14 bg-[#F5F5F2] rounded-full flex items-center justify-center">
                                <i
                                    className={`fa-solid ${
                                        isLogin
                                            ? "fa-right-to-bracket"
                                            : registrationType === "organization"
                                                ? "fa-building"
                                                : "fa-user-plus"
                                    } text-xl text-[#587795]`}
                                ></i>
                            </div>
                        </div>

                        <h2 className="text-2xl font-semibold text-[#302447]">
                            {isLogin
                                ? "Welcome Back"
                                : registrationType === "organization"
                                    ? "Register Your Organization"
                                    : "Create Your Account"}
                        </h2>

                        <p className="text-sm text-[#81788e] mt-2">
                            {isLogin
                                ? "Sign in to continue to ShiGuang."
                                : registrationType === "organization"
                                    ? "Join ShiGuang and start hosting events."
                                    : "Join ShiGuang and discover your next experience."}
                        </p>

                        <div className="w-12 h-[2px] bg-[#B18D58] mx-auto mt-5"></div>

                    </div>

                    {/* FORM */}
                    <div className="px-7 pb-8">

                        <form
                            onSubmit={handleSubmit}
                            className="space-y-5"
                        >

                            {/* REGISTRATION TYPE */}
                            {!isLogin && (
                                <div>
                                    <label className="block text-sm font-medium text-[#424B56] mb-2">
                                        Account Type
                                    </label>

                                    <select
                                        name="registrationType"
                                        value={registrationType}
                                        onChange={(e) => {
                                            setRegistrationType(
                                                e.target.value as RegistrationType
                                            );
                                            setMessage("");
                                            setIsError(false);
                                        }}
                                        className="w-full px-4 py-3 bg-[#FDFDFC] border border-[#E8E7E3] rounded-lg text-sm text-[#424B56] outline-none focus:border-[#587795] transition"
                                    >
                                        <option value="user">
                                            Individual Account
                                        </option>
                                        <option value="organization">
                                            Organization Account
                                        </option>
                                    </select>
                                </div>
                            )}

                            {/* USER NAME FIELDS */}
                            {!isLogin && registrationType === "user" && (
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
                                            className="w-full px-4 py-3 bg-[#FDFDFC] border border-[#E8E7E3] rounded-lg text-sm text-[#424B56] outline-none focus:border-[#587795] transition"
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
                                            className="w-full px-4 py-3 bg-[#FDFDFC] border border-[#E8E7E3] rounded-lg text-sm text-[#424B56] outline-none focus:border-[#587795] transition"
                                        />
                                    </div>

                                </div>
                            )}

                            {/* USER EVENT INTERESTS */}
                            {!isLogin && registrationType === "user" && (
                                <div>
                                    <div className="mb-3">
                                        <label className="block text-sm font-medium text-[#424B56]">
                                            Event Interests
                                            <span className="text-[#999] font-normal"> (Optional)</span>
                                        </label>
                                        <p className="text-xs text-[#999] mt-1">
                                            Select the event categories you enjoy. You can change these later from your profile.
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2">
                                        {[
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
                                        ].map((category) => {
                                            const selected = formData.interests.includes(category);

                                            return (
                                                <label
                                                    key={category}
                                                    className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-xs transition cursor-pointer ${
                                                        selected
                                                            ? "border-[#587795] bg-[#EEF2F5] text-[#425F7B]"
                                                            : "border-[#E8E7E3] bg-[#FDFDFC] text-[#777] hover:border-[#587795]"
                                                    }`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={selected}
                                                        onChange={() => toggleInterest(category)}
                                                        className="accent-[#587795]"
                                                    />
                                                    <span>{category}</span>
                                                </label>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* ORGANIZATION NAME FIELDS */}
                            {!isLogin && registrationType === "organization" && (
                                <>
                                    <div>
                                        <label className="block text-sm font-medium text-[#424B56] mb-2">
                                            Organization Name
                                        </label>

                                        <input
                                            type="text"
                                            name="orgName"
                                            placeholder="Enter organization name"
                                            value={formData.orgName}
                                            onChange={handleChange}
                                            required
                                            className="w-full px-4 py-3 bg-[#FDFDFC] border border-[#E8E7E3] rounded-lg text-sm text-[#424B56] outline-none focus:border-[#587795] transition"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-[#424B56] mb-2">
                                            Short Name
                                        </label>

                                        <input
                                            type="text"
                                            name="shortName"
                                            placeholder="Example: IUBAT"
                                            value={formData.shortName}
                                            onChange={handleChange}
                                            required
                                            className="w-full px-4 py-3 bg-[#FDFDFC] border border-[#E8E7E3] rounded-lg text-sm text-[#424B56] outline-none focus:border-[#587795] transition"
                                        />
                                    </div>

                                    {/* LOCATION */}
                                    <div>
                                        <label className="block text-sm font-medium text-[#424B56] mb-2">
                                            City
                                        </label>

                                        <input
                                            type="text"
                                            name="city"
                                            placeholder="Enter city"
                                            value={formData.city}
                                            onChange={handleChange}
                                            required
                                            className="w-full px-4 py-3 bg-[#FDFDFC] border border-[#E8E7E3] rounded-lg text-sm text-[#424B56] outline-none focus:border-[#587795] transition"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-[#424B56] mb-2">
                                            Road / Street Address
                                        </label>

                                        <input
                                            type="text"
                                            name="road"
                                            placeholder="Enter road or street address"
                                            value={formData.road}
                                            onChange={handleChange}
                                            required
                                            className="w-full px-4 py-3 bg-[#FDFDFC] border border-[#E8E7E3] rounded-lg text-sm text-[#424B56] outline-none focus:border-[#587795] transition"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-[#424B56] mb-2">
                                            ZIP Code
                                        </label>

                                        <input
                                            type="text"
                                            name="zipCode"
                                            placeholder="Enter ZIP code"
                                            value={formData.zipCode}
                                            onChange={handleChange}
                                            required
                                            className="w-full px-4 py-3 bg-[#FDFDFC] border border-[#E8E7E3] rounded-lg text-sm text-[#424B56] outline-none focus:border-[#587795] transition"
                                        />
                                    </div>

                                    {/* WEBSITE */}
                                    <div>
                                        <label className="block text-sm font-medium text-[#424B56] mb-2">
                                            Website
                                            <span className="text-[#999] font-normal">
                                                {" "}(Optional)
                                            </span>
                                        </label>

                                        <input
                                            type="url"
                                            name="website"
                                            placeholder="https://example.com"
                                            value={formData.website}
                                            onChange={handleChange}
                                            className="w-full px-4 py-3 bg-[#FDFDFC] border border-[#E8E7E3] rounded-lg text-sm text-[#424B56] outline-none focus:border-[#587795] transition"
                                        />
                                    </div>

                                    {/* PHONE NUMBERS */}
                                    <div>
                                        <label className="block text-sm font-medium text-[#424B56] mb-2">
                                            Phone Numbers
                                            <span className="text-[#999] font-normal">
                                                {" "}(Optional)
                                            </span>
                                        </label>

                                        <input
                                            type="text"
                                            name="phoneNumbers"
                                            placeholder="01XXXXXXXXX, 01XXXXXXXXX"
                                            value={formData.phoneNumbers}
                                            onChange={handleChange}
                                            className="w-full px-4 py-3 bg-[#FDFDFC] border border-[#E8E7E3] rounded-lg text-sm text-[#424B56] outline-none focus:border-[#587795] transition"
                                        />

                                        <p className="text-xs text-[#999] mt-2">
                                            Separate multiple phone numbers with commas.
                                        </p>
                                    </div>
                                </>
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
                                        className="w-full pl-11 pr-4 py-3 bg-[#FDFDFC] border border-[#E8E7E3] rounded-lg text-sm text-[#424B56] outline-none focus:border-[#587795] transition"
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
                                        minLength={isLogin ? undefined : 8}
                                        required
                                        className="w-full pl-11 pr-4 py-3 bg-[#FDFDFC] border border-[#E8E7E3] rounded-lg text-sm text-[#424B56] outline-none focus:border-[#587795] transition"
                                    />
                                </div>

                                <p className="text-xs text-[#999] mt-2">
                                    {isLogin
                                        ? "Enter your registered password."
                                        : "Password must be at least 8 characters."}
                                </p>
                            </div>

                            {/* SUBMIT */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-[#587795] hover:bg-[#486580] disabled:opacity-60 disabled:cursor-not-allowed text-white py-3 rounded-lg text-sm font-medium transition duration-300 shadow-sm"
                            >
                                {loading
                                    ? "Please wait..."
                                    : isLogin
                                        ? "Login"
                                        : registrationType === "organization"
                                            ? "Register Organization"
                                            : "Create Account"
                                }

                                {!loading && (
                                    <i className="fa-solid fa-arrow-right ml-2"></i>
                                )}
                            </button>

                        </form>

                        {/* MESSAGE */}
                        {message && (
                            <div className={`mt-5 p-3 rounded-lg border ${
                                isError
                                    ? "bg-red-50 border-red-200"
                                    : "bg-[#F5F5F2] border-[#E8E7E3]"
                            }`}>
                                <p className={`text-sm text-center ${
                                    isError
                                        ? "text-red-600"
                                        : "text-[#587795]"
                                }`}>
                                    {message}
                                </p>
                            </div>
                        )}

                        {/* LOGIN / REGISTER TOGGLE */}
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
                                        setIsError(false);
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