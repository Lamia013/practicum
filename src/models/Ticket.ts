
import mongoose, { Schema, Document } from "mongoose";

export const TICKET_TYPES = [
    "Early Bird",
    "Regular",
    "Premium"
] as const;

export type TicketTypeName = (typeof TICKET_TYPES)[number];

export const TICKET_STATUSES = [
    "Pending",
    "Confirmed",
    "Cancelled"
] as const;

export type TicketStatus = (typeof TICKET_STATUSES)[number];

export interface ITicket extends Document {
    user: mongoose.Types.ObjectId;
    event: mongoose.Types.ObjectId;
    organization: mongoose.Types.ObjectId;
    overseenBy?: mongoose.Types.ObjectId;

    ticketType: TicketTypeName;
    seat?: string;
    price: number;

    qrToken?: string;
    status: TicketStatus;
    date: Date;
}

const ticketSchema = new Schema<ITicket>(
    {
        user: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        event: {
            type: Schema.Types.ObjectId,
            ref: "Event",
            required: true
        },

        organization: {
            type: Schema.Types.ObjectId,
            ref: "Organization",
            required: true
        },

        overseenBy: {
            type: Schema.Types.ObjectId,
            ref: "Admin"
        },

        ticketType: {
            type: String,
            required: true,
            enum: [...TICKET_TYPES]
        },

        seat: {
            type: String,
            trim: true,
            uppercase: true
        },

        price: {
            type: Number,
            required: true,
            min: 0
        },

        qrToken: {
            type: String,
            unique: true,
            sparse: true
        },

        status: {
            type: String,
            required: true,
            enum: [...TICKET_STATUSES],
            default: "Pending"
        },

        date: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: true
    }
);

// A seat can only be sold once per event.
// Tickets without assigned seats do not participate in this index.
ticketSchema.index(
    { event: 1, seat: 1 },
    {
        unique: true,
        partialFilterExpression: {
            status: "Confirmed",
            seat: { $type: "string" }
        }
    }
);

const Ticket = mongoose.model<ITicket>("Ticket", ticketSchema);

export default Ticket;
