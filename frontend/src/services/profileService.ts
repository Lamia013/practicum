
import { apiRequest } from "./api.js";

// Get user profile
export const getMyProfile = () =>
    apiRequest("/api/profile");

// Update user profile
export const updateMyProfile = (profile: {
    firstName: string;
    lastName: string;
    email: string;
    phoneNumbers: string[];
}) => apiRequest("/api/profile", {
    method: "PATCH",
    body: JSON.stringify(profile)
});

// Get user's tickets
export const getMyTickets = () =>
    apiRequest("/api/profile/tickets");

// Get user's payments
export const getMyPayments = () =>
    apiRequest("/api/profile/payments");

// Get dashboard summary
export const getProfileSummary = () =>
    apiRequest("/api/profile/summary");
// Change account password
export const changeMyPassword = (passwordData: {
    newPassword: string;
}) => apiRequest("/api/profile/change-password", {
    method: "PATCH",
    body: JSON.stringify(passwordData)
});