
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export async function apiRequest(
    endpoint: string,
    options: RequestInit = {}
) {
    const token = localStorage.getItem("token");

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        cache: "no-store",
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers,
        },
    });

    const text = await response.text();

    console.log("API REQUEST:", endpoint);
    console.log("TOKEN EXISTS:", !!token);
    console.log("STATUS:", response.status);
    console.log("RESPONSE:", text);

    let data;

    try {
        data = JSON.parse(text);
    } catch {
        throw new Error("Server returned an invalid JSON response.");
    }

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
    }

    return data;
}
