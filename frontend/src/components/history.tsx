import { useEffect, useState } from "react";
import QRCode from "qrcode";

interface Ticket {
    _id: string;
    event?: {
        title?: string;
        image?: string;
        eventDate?: string;
        venue?: string;
        location?: string;
    };
    ticketType: string;
    seat?: string;
    price: number;
    qrToken?: string;
    status: string;
    date?: string;
    createdAt?: string;
}

interface HistoryProps {
    bookings: Ticket[];
    formatPrice: (price: number) => string;
}

function TicketQR({ qrToken }: { qrToken?: string }) {
    const [qrImage, setQrImage] = useState("");

    useEffect(() => {
        if (!qrToken) return;

        let active = true;

        QRCode.toDataURL(qrToken, {
            width: 200,
            margin: 2,
            errorCorrectionLevel: "H",
        })
            .then((url) => {
                if (active) setQrImage(url);
            })
            .catch((error) => {
                console.error("QR generation failed:", error);
            });

        return () => {
            active = false;
        };
    }, [qrToken]);

    if (!qrToken) {
        return (
            <p className="text-xs text-red-500">
                QR code unavailable
            </p>
        );
    }

    if (!qrImage) {
        return (
            <p className="text-xs text-[#999]">
                Generating QR code...
            </p>
        );
    }

    return (
        <img
            src={qrImage}
            alt="Ticket QR Code"
            className="w-40 h-40 object-contain"
        />
    );
}

function History({ bookings, formatPrice }: HistoryProps) {
    return (
        <div className="space-y-5">
            {bookings.map((ticket) => (
                <div
                    key={ticket._id}
                    className="border border-[#E8E7E3] rounded-xl overflow-hidden"
                >
                    <div className="flex flex-col md:flex-row">

                        {/* Event information */}
                        <div className="flex-1 p-5">
                            <h3 className="text-lg font-semibold text-[#302B43]">
                                {ticket.event?.title || "Event"}
                            </h3>

                            <p className="text-xs text-[#999] mt-2">
                                Ticket ID: {ticket._id}
                            </p>

                            <div className="mt-5 space-y-2 text-sm">
                                <p>
                                    <span className="text-[#999]">Ticket type:</span>{" "}
                                    {ticket.ticketType}
                                </p>

                                <p>
                                    <span className="text-[#999]">Seat:</span>{" "}
                                    {ticket.seat || "General admission"}
                                </p>

                                <p>
                                    <span className="text-[#999]">Event date:</span>{" "}
                                    {ticket.event?.eventDate
                                        ? new Date(ticket.event.eventDate).toLocaleDateString("en-GB")
                                        : "N/A"}
                                </p>

                                <p>
                                    <span className="text-[#999]">Venue:</span>{" "}
                                    {ticket.event?.venue || ticket.event?.location || "N/A"}
                                </p>

                                <p>
                                    <span className="text-[#999]">Price:</span>{" "}
                                    <span className="font-semibold text-[#424B56]">
                                        {formatPrice(ticket.price)}
                                    </span>
                                </p>
                            </div>

                            <span className={`inline-block mt-5 px-3 py-1.5 rounded-full text-xs font-semibold ${
                                ticket.status === "Confirmed"
                                    ? "bg-[#E4F2E9] text-[#43815C]"
                                    : ticket.status === "Cancelled"
                                    ? "bg-[#FBE7E5] text-[#BB625A]"
                                    : "bg-[#FBF2D9] text-[#A27D31]"
                            }`}>
                                {ticket.status}
                            </span>
                        </div>

                        {/* QR code */}
                        <div className="md:w-56 bg-[#F7F8F8] border-t md:border-t-0 md:border-l border-[#E8E7E3] p-5 flex flex-col items-center justify-center">
                            <p className="text-sm font-semibold text-[#302B43] mb-3">
                                Your Ticket QR
                            </p>

                            <div className="bg-white p-2 rounded-lg border border-[#E8E7E3]">
                                <TicketQR qrToken={ticket.qrToken} />
                            </div>

                            <p className="text-[10px] text-[#999] text-center mt-3">
                                Present this QR code at the event entrance.
                            </p>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}

export default History;