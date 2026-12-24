import mongoose, { Schema, Document } from "mongoose";
import { TICKET_TYPES, type TicketTypeName } from "./Ticket.js";

interface ITicketType {
    name: TicketTypeName;
    price: number;
    quantity: number;
}

export interface IEvent extends Document {
    title: string;
    venue: string;
    location: string;
    category: string;
    tags: string[];
    description: string;
    image: string;
    eventDate: Date;
    totalSeats: number;
    ticketTypes: ITicketType[];
    organization: mongoose.Types.ObjectId;
    managedBy?: mongoose.Types.ObjectId;
}

const ticketTypeSchema = new Schema<ITicketType>(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            enum: TICKET_TYPES
        },

        price: {
            type: Number,
            required: true,
            min: 0
        },

        quantity: {
            type: Number,
            required: true,
            min: 1
        }
    },
    { _id: true }
);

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

        location: {
            type: String,
            required: true,
            trim: true
        },

        category: {
            type: String,
            required: true,
            enum: [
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
            ]
        },

        tags: {
            type: [String],
            default: []
        },

        description: {
            type: String,
            required: true
        },

        image: {
            type: String,
            default: "/assets/e2.webp"
        },

        eventDate: {
            type: Date,
            required: true
        },

        totalSeats: {
            type: Number,
            required: true,
            min: 1
        },

        ticketTypes: {
            type: [ticketTypeSchema],
            required: true,
            validate: {
                validator: (types: ITicketType[]) => types.length > 0,
                message: "At least one ticket type is required."
            }
        },

        organization: {
            type: Schema.Types.ObjectId,
            ref: "Organization",
            required: true
        },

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