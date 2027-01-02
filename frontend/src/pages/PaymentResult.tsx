
import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";

interface EventInfo {
    title?: string;
    venue?: string;
    location?: string;
    eventDate?: string;
}

interface UserInfo {
    firstName?: string;
    lastName?: string;
    email?: string;
    phoneNumbers?: string[];
}

interface TicketInfo {
    _id: string;
    ticketType: string;
    seat?: string;
    price: number;
    qrToken?: string;
    status: string;
    user?: UserInfo;
    event?: EventInfo;
}

const API = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

function PaymentResult() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const status = searchParams.get("status")?.toLowerCase();
    const tranId = searchParams.get("tranId");

    const isSuccess = status === "success";
    const isFailed = status === "fail" || status === "failed";

    const [tickets, setTickets] = useState<TicketInfo[]>([]);
    const [loadingTickets, setLoadingTickets] = useState(false);
    const [ticketError, setTicketError] = useState("");
    const [showTickets, setShowTickets] = useState(false);

    useEffect(() => {
        if (!isSuccess || !tranId) return;

        const fetchTickets = async () => {
            const token = localStorage.getItem("token");

            if (!token) {
                setTicketError("Please log in to view your tickets.");
                return;
            }

            try {
                setLoadingTickets(true);
                setTicketError("");

                const response = await fetch(
                    `${API}/api/payments/${encodeURIComponent(tranId)}/tickets`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Could not retrieve your tickets."
                    );
                }

                setTickets(data.tickets || []);

            } catch (error) {
                setTicketError(
                    error instanceof Error
                        ? error.message
                        : "Could not retrieve your tickets."
                );
            } finally {
                setLoadingTickets(false);
            }
        };

        fetchTickets();
    }, [isSuccess, tranId]);

    const formatPrice = (amount: number) => {
        return `৳${amount.toLocaleString("en-BD", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;
    };

    const formatEventDate = (date?: string) => {
        if (!date) return "N/A";

        return new Date(date).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric"
        });
    };

    // All ticket information is embedded directly inside the QR code.
    const generateQRData = (ticket: TicketInfo) => {
        const user = ticket.user;
        const event = ticket.event;

        return JSON.stringify({
            system: "ShiGuang Event Ticket",

            customer: {
                name: user
                    ? `${user.firstName || ""} ${user.lastName || ""}`.trim()
                    : "N/A",

                email: user?.email || "N/A",

                phone: user?.phoneNumbers?.[0] || "N/A"
            },

            ticket: {
                ticketId: ticket._id,
                ticketType: ticket.ticketType,
                seat: ticket.seat || "General Admission",
                price: formatPrice(ticket.price),
                status: ticket.status,
                verificationToken: ticket.qrToken || null
            },

            event: {
                title: event?.title || "N/A",
                date: formatEventDate(event?.eventDate),
                venue: event?.venue || "N/A",
                location: event?.location || "N/A"
            }
        });
    };

    const colors = isSuccess
        ? {
            iconBg: "bg-green-50 border-green-200",
            icon: "fa-check text-green-600",
            heading: "text-green-700",
            badge: "bg-white text-green-700 border-green-200",
            badgeIcon: "fa-circle-check",
            messageBg: "bg-green-50",
            messageIcon: "text-green-600",
            messageText: "text-green-800",
            statusText: "Successful",
            badgeText: "Verified"
        }
        : isFailed
        ? {
            iconBg: "bg-red-50 border-red-200",
            icon: "fa-xmark text-red-600",
            heading: "text-red-700",
            badge: "bg-white text-red-700 border-red-200",
            badgeIcon: "fa-circle-xmark",
            messageBg: "bg-red-50",
            messageIcon: "text-red-600",
            messageText: "text-red-800",
            statusText: "Failed",
            badgeText: "Failed"
        }
        : {
            iconBg: "bg-[#F5F5F2] border-[#E8E7E3]",
            icon: "fa-clock text-[#B18D58]",
            heading: "text-[#302447]",
            badge: "bg-white text-[#999999] border-[#E8E7E3]",
            badgeIcon: "fa-clock",
            messageBg: "bg-[#F5F5F2]",
            messageIcon: "text-[#B18D58]",
            messageText: "text-[#777777]",
            statusText: "Not Confirmed",
            badgeText: "Pending"
        };

    return (
        <div className="min-h-[70vh] bg-white text-[#424B56] px-5 py-12">

            <div className="w-full max-w-lg mx-auto border border-[#E8E7E3] rounded-2xl shadow-sm overflow-hidden p-6 sm:p-10">

                {/* STATUS */}
                <div className="text-center">

                    <div className={`w-16 h-16 mx-auto mb-5 rounded-full flex items-center justify-center border ${colors.iconBg}`}>
                        <i className={`fa-solid ${colors.icon} text-2xl`} />
                    </div>

                    <h1 className={`text-xl font-semibold ${colors.heading}`}>
                        {isSuccess
                            ? "Payment Successful!"
                            : isFailed
                            ? "Payment Failed!"
                            : "Payment Status"}
                    </h1>

                    <p className="text-xs text-[#999999] mt-2">
                        {isSuccess
                            ? "Your transaction has been completed."
                            : isFailed
                            ? "Unfortunately, your payment could not be completed."
                            : "Your payment confirmation is currently unavailable."}
                    </p>

                </div>

                {/* PAYMENT INFORMATION */}
                <div className="border border-[#E8E7E3] rounded-lg mt-8 overflow-hidden">

                    <div className="bg-[#F5F5F2] px-5 py-3 flex items-center justify-between">
                        <p className="text-xs font-semibold text-[#424B56]">
                            Payment Information
                        </p>

                        <span className={`text-[10px] px-2 py-1 rounded-sm border ${colors.badge}`}>
                            <i className={`fa-solid ${colors.badgeIcon} mr-1`} />
                            {colors.badgeText}
                        </span>
                    </div>

                    <div className="p-5 flex flex-col gap-4">

                        <div className="flex justify-between items-center gap-3">
                            <p className="text-xs text-[#999999]">
                                Payment Status
                            </p>

                            <p className={`text-xs font-medium ${colors.heading}`}>
                                {colors.statusText}
                            </p>
                        </div>

                        <div className="border-t border-[#E8E7E3]" />

                        <div>
                            <p className="text-xs text-[#999999] mb-1">
                                Transaction ID
                            </p>

                            <p className="text-xs font-medium text-[#302447] break-all">
                                {tranId || "Not available"}
                            </p>
                        </div>

                    </div>
                </div>

                {/* MESSAGE */}
                <div className={`mt-5 flex items-start gap-3 rounded-lg p-4 ${colors.messageBg}`}>

                    <i className={`fa-solid ${
                        isSuccess
                            ? "fa-circle-info"
                            : isFailed
                            ? "fa-circle-exclamation"
                            : "fa-triangle-exclamation"
                    } ${colors.messageIcon} mt-0.5`} />

                    <p className={`text-xs leading-5 ${colors.messageText}`}>
                        {isSuccess
                            ? "Your payment has been verified and your tickets have been confirmed."
                            : isFailed
                            ? "Your payment was unsuccessful. No tickets have been confirmed through this transaction."
                            : "We could not confirm your payment. Please check its status before trying again."}
                    </p>

                </div>

                {/* VIEW TICKETS BUTTON */}
                {isSuccess && (
                    <button
                        onClick={() => setShowTickets(true)}
                        disabled={loadingTickets || tickets.length === 0}
                        className="w-full bg-[#587795] hover:bg-[#B18D58] text-white rounded-full py-3 text-xs font-semibold transition duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <i className="fa-solid fa-qrcode mr-2" />
                        {loadingTickets
                            ? "Loading Tickets..."
                            : "View Tickets & QR Codes"}
                    </button>
                )}

                {/* LOADING */}
                {isSuccess && loadingTickets && (
                    <div className="text-center mt-4">
                        <i className="fa-solid fa-spinner fa-spin text-[#587795]" />
                        <p className="text-xs text-[#999999] mt-2">
                            Retrieving your tickets...
                        </p>
                    </div>
                )}

                {/* ERROR */}
                {isSuccess && ticketError && (
                    <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
                        <p className="text-xs text-red-600">
                            {ticketError}
                        </p>
                    </div>
                )}

                {/* NO TICKETS */}
                {isSuccess && !loadingTickets && !ticketError && tickets.length === 0 && (
                    <p className="text-xs text-[#999999] text-center mt-4">
                        No tickets were found for this transaction.
                    </p>
                )}

                {/* TICKET POPUP */}
                {showTickets && (
                    <div
                        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
                        onClick={() => setShowTickets(false)}
                    >
                        <div
                            className="bg-white w-full max-w-lg max-h-[90vh] rounded-2xl shadow-xl overflow-hidden flex flex-col"
                            onClick={e => e.stopPropagation()}
                        >

                            {/* POPUP HEADER */}
                            <div className="bg-[#F5F5F2] px-5 py-4 flex items-center justify-between border-b border-[#E8E7E3] shrink-0">

                                <div>
                                    <h2 className="text-base font-semibold text-[#302447]">
                                        Your Tickets
                                    </h2>

                                    <p className="text-[11px] text-[#999999] mt-1">
                                        Your tickets with complete information in each QR code
                                    </p>
                                </div>

                                <button
                                    onClick={() => setShowTickets(false)}
                                    className="w-8 h-8 rounded-full hover:bg-[#E8E7E3] text-[#777777] transition flex items-center justify-center"
                                    aria-label="Close tickets"
                                >
                                    <i className="fa-solid fa-xmark" />
                                </button>

                            </div>

                            {/* TICKET CONTENT */}
                            <div className="overflow-y-auto p-5 flex flex-col gap-4">

                                {tickets.map((ticket, index) => (
                                    <div
                                        key={ticket._id}
                                        className="border border-[#E8E7E3] rounded-xl overflow-hidden"
                                    >

                                        {/* TICKET HEADER */}
                                        <div className="bg-[#F5F5F2] px-4 py-3 flex justify-between items-center">

                                            <div>
                                                <p className="text-xs font-semibold text-[#302447]">
                                                    Ticket #{index + 1}
                                                </p>

                                                <p className="text-[10px] text-[#999999] mt-1">
                                                    {ticket.ticketType}
                                                </p>
                                            </div>

                                            <span className="text-[10px] text-green-700 bg-green-50 border border-green-200 px-2 py-1 rounded">
                                                {ticket.status}
                                            </span>

                                        </div>

                                        {/* TICKET DETAILS */}
                                        <div className="p-5 flex flex-col items-center">

                                            {ticket.event?.title && (
                                                <p className="text-sm font-semibold text-[#302447] text-center mb-2">
                                                    {ticket.event.title}
                                                </p>
                                            )}

                                            {ticket.event?.venue && (
                                                <p className="text-xs text-[#777777] text-center">
                                                    {ticket.event.venue}
                                                </p>
                                            )}

                                            {ticket.event?.location && (
                                                <p className="text-[11px] text-[#999999] text-center mt-1">
                                                    {ticket.event.location}
                                                </p>
                                            )}

                                            {ticket.event?.eventDate && (
                                                <p className="text-xs text-[#777777] mt-2">
                                                    <i className="fa-regular fa-calendar mr-1" />
                                                    {formatEventDate(ticket.event.eventDate)}
                                                </p>
                                            )}

                                            {ticket.seat && (
                                                <p className="text-xs text-[#777777] mt-2">
                                                    Seat: {ticket.seat}
                                                </p>
                                            )}

                                            {/* COMPLETE QR CODE */}
                                            <div className="my-4">
                                                {ticket.qrToken ? (
                                                    <div className="bg-white p-3 border border-[#E8E7E3] rounded-lg">

                                                        <QRCodeSVG
                                                            value={generateQRData(ticket)}
                                                            size={220}
                                                            level="H"
                                                            includeMargin
                                                        />

                                                    </div>
                                                ) : (
                                                    <p className="text-xs text-red-600">
                                                        QR code is not available for this ticket.
                                                    </p>
                                                )}
                                            </div>

                                            <p className="text-[10px] text-[#999999] text-center mb-1">
                                                Scan to view complete ticket information
                                            </p>

                                            <p className="text-[10px] text-[#999999] break-all text-center">
                                                Ticket ID: {ticket._id}
                                            </p>

                                            <p className="text-xs font-semibold text-[#587795] mt-2">
                                                {formatPrice(ticket.price)}
                                            </p>

                                        </div>
                                    </div>
                                ))}

                            </div>

                            {/* POPUP FOOTER */}
                            <div className="border-t border-[#E8E7E3] p-4 shrink-0">
                                <button
                                    onClick={() => setShowTickets(false)}
                                    className="w-full bg-[#587795] hover:bg-[#B18D58] text-white rounded-full py-3 text-xs font-semibold transition duration-300"
                                >
                                    Close
                                </button>
                            </div>

                        </div>
                    </div>
                )}

                {/* ACTIONS */}
                <div className="mt-7 flex flex-col items-center gap-4">

                    <button
                        onClick={() => navigate("/events")}
                        className="text-xs text-[#587795] hover:text-[#B18D58] transition-colors"
                    >
                        <i className="fa-solid fa-arrow-left mr-1" />
                        Browse Events
                    </button>

                </div>

            </div>
        </div>
    );
}

export default PaymentResult;
