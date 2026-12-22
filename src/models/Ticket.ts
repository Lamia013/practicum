
import mongoose, { Schema, Document } from "mongoose";

export interface ITicket extends Document {
    user: mongoose.Types.ObjectId;
    event: mongoose.Types.ObjectId;
    organization: mongoose.Types.ObjectId;
    overseenBy?: mongoose.Types.ObjectId;
    ticketType: string;
    price: number;
    qrCode: string;
    status: string;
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
            required: true
        },

        price: {
            type: Number,
            required: true,
            min: 0
        },

        qrCode: {
            type: String,
            required: true,
            unique: true
        },

        status: {
            type: String,
            required: true,
            enum: ["Pending", "Confirmed", "Cancelled"],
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

const Ticket = mongoose.model<ITicket>("Ticket", ticketSchema);

export default Ticket;