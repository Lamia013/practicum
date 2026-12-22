import mongoose, { Schema, Document } from "mongoose";

export interface IEvent extends Document {
    title: string;
    venue: string;
    category: string;
    tags: string[];
    description: string;
    totalSeats: number;
    organization: mongoose.Types.ObjectId;
    managedBy?: mongoose.Types.ObjectId;
}

const eventSchema = new Schema<IEvent>(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        venue: {
            type: String,
            required: true,
            trim: true
        },

        category: {
            type: String,
            required: true
        },

        tags: {
            type: [String],
            default: []
        },

        description: {
            type: String,
            required: true
        },

        totalSeats: {
            type: Number,
            required: true,
            min: 1
        },

        // Organization that creates the event
        organization: {
            type: Schema.Types.ObjectId,
            ref: "Organization",
            required: true
        },

        // Admin who manages the event
        managedBy: {
            type: Schema.Types.ObjectId,
            ref: "Admin"
        }
    },
    {
        timestamps: true
    }
);

const Event = mongoose.model<IEvent>("Event", eventSchema);

export default Event;