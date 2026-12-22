import mongoose, { Schema, Document } from "mongoose";

export interface IAdmin extends Document {
    firstName: string;
    lastName: string;
    password: string;
    phoneNumbers: string[];
    email: string;
}

const adminSchema = new Schema<IAdmin>(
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

        password: {
            type: String,
            required: true
        },

        phoneNumbers: {
            type: [String],
            default: []
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        }
    },
    {
        timestamps: true
    }
);

const Admin = mongoose.model<IAdmin>("Admin", adminSchema);

export default Admin;