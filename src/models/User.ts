
import mongoose, { Schema } from "mongoose";

export interface IUser {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    phoneNumbers: string[];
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