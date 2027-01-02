import mongoose, { Schema } from "mongoose";

// Keep these values consistent with your Event categories.
export const EVENT_CATEGORIES = [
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
] as const;

export type EventCategory = typeof EVENT_CATEGORIES[number];

export interface IUser {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    phoneNumbers: string[];
    interests: string[];
    favoriteEvents: mongoose.Types.ObjectId[];
    bookedTickets: mongoose.Types.ObjectId[];
}

const userSchema = new Schema<IUser>(
    {
        firstName: {
            type: String,
            required: true,
            trim: true
        },

        lastName: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            required: true
        },

        phoneNumbers: {
            type: [String],
            default: []
        },

        // User's preferred event categories
        interests: {
            type: [String],
            enum: [...EVENT_CATEGORIES],
            default: []
        },

        favoriteEvents: {
            type: [Schema.Types.ObjectId],
            ref: "Event",
            default: []
        },

        bookedTickets: {
            type: [Schema.Types.ObjectId],
            ref: "Ticket",
            default: []
        }
    },
    {
        timestamps: true
    }
);

const User = mongoose.model<IUser>("User", userSchema);

export default User;