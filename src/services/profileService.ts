import { apiRequest } from "./api";

export const getMyProfile = () =>
    apiRequest("/api/users/me");

export const updateMyProfile = (profile: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    birthDate: string;
    address: string;
}) =>
    apiRequest("/api/users/me", {
        method: "PATCH",
        body: JSON.stringify(profile),
    });

export const getMyBookings = () =>
    apiRequest("/api/bookings/my");

export const getMyPayments = () =>
    apiRequest("/api/payments/my");