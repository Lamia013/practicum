import { apiRequest } from "./api.js";

export const getMyProfile = () => apiRequest("/api/profile");

export const updateMyProfile = (profile: {
    firstName: string;
    lastName: string;
    email: string;
    phoneNumbers: string[];
    interests: string[];
}) => apiRequest("/api/profile", {
    method: "PATCH",
    body: JSON.stringify(profile)
});

export const getMyTickets = () => apiRequest("/api/profile/tickets");

export const getMyPayments = () => apiRequest("/api/profile/payments");

export const getProfileSummary = () => apiRequest("/api/profile/summary");

export const changeMyPassword = (passwordData: {
    newPassword: string;
}) => apiRequest("/api/profile/change-password", {
    method: "PATCH",
    body: JSON.stringify(passwordData)
});