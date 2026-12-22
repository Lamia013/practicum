import Navbar from "./Navbar";
import { useState } from "react";
import "./App.css";

function App() {
    const [isLogin, setIsLogin] = useState(true);

    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        password: ""
    });

    const [message, setMessage] = useState("");
    const [user, setUser] = useState(null);

    // Handle input changes
    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    // Handle form submission
    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage("");

        const endpoint = isLogin ? "login" : "register";

        // Combine first and last name for registration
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
                setMessage(data.message);
                return;
            }

            if (isLogin) {
                localStorage.setItem("token", data.token);
                setUser(data.user);
                setMessage(data.message);
            } else {
                setMessage(data.message);

                setFormData({
                    firstName: "",
                    lastName: "",
                    email: "",
                    password: ""
                });
            }

        } catch (error) {
            setMessage("Cannot connect to the server.");
        }
    };

    // Handle logout
    const logout = () => {
        localStorage.removeItem("token");
        setUser(null);
        setMessage("You have logged out.");
    };

    // Logged-in user view
    if (user) {
        return (
            <div className="register">
                <h2>Welcome, {user.name}!</h2>
                <p>You are successfully logged in.</p>
                <p>Email: {user.email}</p>
                <button onClick={logout}>Logout</button>
            </div>
        );
    }

    // Login and registration view
    return (
        <>
            <Navbar />
            <div className="register">

                <div>
                    <h2>{isLogin ? "Login" : "Create Account"}</h2>
                    <p>
                        {isLogin
                            ? "Welcome back!"
                            : "Create your account"}
                    </p>
                </div>

                <div className="registerForm">
                    <form onSubmit={handleSubmit}>

                        {!isLogin && (
                            <>
                                <label>First Name</label>
                                <input
                                    type="text"
                                    name="firstName"
                                    placeholder="First Name"
                                    value={formData.firstName}
                                    onChange={handleChange}
                                    required
                                />

                                <label>Last Name</label>
                                <input
                                    type="text"
                                    name="lastName"
                                    placeholder="Last Name"
                                    value={formData.lastName}
                                    onChange={handleChange}
                                    required
                                />
                            </>
                        )}

                        <label>Email Address</label>
                        <input
                            type="email"
                            name="email"
                            placeholder="Email Address"
                            value={formData.email}
                            onChange={handleChange}
                            required
                        />

                        <label>Password</label>
                        <input
                            type="password"
                            name="password"
                            placeholder="Password"
                            value={formData.password}
                            onChange={handleChange}
                            minLength={8}
                            required
                        />

                        <button type="submit">
                            {isLogin ? "Login" : "Create Account"}
                        </button>

                    </form>
                </div>

                {message && (
                    <p className="message">{message}</p>
                )}

                <div>
                    <p>
                        {isLogin
                            ? "Don't have an account?"
                            : "Already an account holder?"}

                        <span
                            className="toggle"
                            onClick={() => {
                                setIsLogin(!isLogin);
                                setMessage("");
                            }}
                        >
                            {isLogin ? " Register" : " Login"}
                        </span>
                    </p>
                </div>

            </div>
        </>
    );
}

export default App;