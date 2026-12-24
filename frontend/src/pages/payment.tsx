import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import eventPoster from "../assets/event pics/e2.webp";

interface TicketType {
    name: string;
    price: number;
    quantity: number;
}

interface EventData {
    _id: string;
    title: string;
    venue: string;
    location: string;
    category: string;
    description: string;
    image: string;
    eventDate: string;
    ticketTypes: TicketType[];
}

interface SelectedSeat {
    id: string;
    price: number;
}

interface CheckoutState {
    event: EventData;
    ticket: TicketType;
    ticketName: string;
    ticketPrice: number;
    quantity: number;
    ticketTotal: number;
    seats?: SelectedSeat[];
    seatSurcharge: number;
    total: number;
}

interface PaymentResponse {
    success: boolean;
    message: string;
    gatewayUrl?: string;
    tranId?: string;
}

const API = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

function Payment() {
    const location = useLocation();
    const navigate = useNavigate();

    const booking = location.state as CheckoutState | null;

    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState("");

    if (
        !booking?.event?._id ||
        !booking?.ticket?.name ||
        !Number.isInteger(booking.quantity) ||
        booking.quantity < 1 ||
        booking.quantity > 10
    ) {
        return (
            <div className="w-11/12 mx-auto py-20 text-center">
                <i className="fa-solid fa-ticket text-3xl text-[#B18D58] mb-4" />

                <h2 className="text-lg font-semibold text-[#302447]">
                    No checkout information found
                </h2>

                <p className="text-sm text-[#777777] mt-2 mb-5">
                    Please select your tickets first.
                </p>

                <button
                    onClick={() => navigate("/events")}
                    className="bg-[#587795] hover:bg-[#45647F] text-white px-6 py-3 rounded-full text-sm"
                >
                    Browse Events
                </button>
            </div>
        );
    }

    const { event, ticket } = booking;
    const seats = Array.isArray(booking.seats) ? booking.seats : [];

    // Assigned-seat bookings use the number of selected seats.
    // General-admission bookings use the selected ticket quantity.
    const hasAssignedSeats = seats.length > 0;
    const quantity = hasAssignedSeats ? seats.length : booking.quantity;

    const ticketTotal = ticket.price * quantity;

    const seatSurcharge = seats.reduce((total, seat) => {
        const row = seat.id.charAt(0).toUpperCase();
        return total + ("ABCD".includes(row) ? 400 : 300);
    }, 0);

    const serviceFee = 0;
    const total = ticketTotal + seatSurcharge + serviceFee;

    const formatPrice = (amount: number) => {
        return "৳" + amount.toLocaleString("en-BD", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    };

    const formatDate = (date: string) => {
        if (!date) return "Date not available";

        return new Date(date).toLocaleString("en-GB", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    const makePayment = async () => {
        if (processing) return;

        setError("");

        const token = localStorage.getItem("token");

        if (!token) {
            setError("Please log in before purchasing tickets.");
            return;
        }

        if (
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > 10
        ) {
            setError("Please select between 1 and 10 tickets.");
            return;
        }

        if (
            hasAssignedSeats &&
            new Set(seats.map(seat => seat.id)).size !== seats.length
        ) {
            setError("Duplicate seats were detected. Please select your seats again.");
            return;
        }

        try {
            setProcessing(true);

            const response = await fetch(`${API}/api/payments/initiate`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    eventId: event._id,
                    ticketType: ticket.name,
                    quantity,
                    seats: seats.map(seat => seat.id)
                })
            });

            const data: PaymentResponse = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Could not start the payment process."
                );
            }

            if (!data.gatewayUrl) {
                throw new Error("SSLCommerz did not return a checkout URL.");
            }

            window.location.assign(data.gatewayUrl);

        } catch (err) {
            console.error("Payment initiation error:", err);

            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong. Please try again."
            );

            setProcessing(false);
        }
    };

    return (
        <div className="bg-white text-[#424B56]">

            {/* HEADER */}
            <div className="w-11/12 mx-auto py-5 border-b border-[#E8E7E3]">

                <button
                    onClick={() => navigate(-1)}
                    className="text-sm text-[#777777] hover:text-[#587795] transition-colors"
                >
                    <i className="fa-solid fa-arrow-left mr-1" />
                    Back to ticket selection
                </button>

                <div className="mt-5">
                    <h1 className="text-2xl font-semibold text-[#302447]">
                        Checkout
                    </h1>

                    <p className="text-xs text-[#999999] mt-1">
                        Review your tickets and complete your payment.
                    </p>
                </div>
            </div>

            {/* MAIN CONTENT */}
            <div className="w-11/12 md:w-10/12 lg:w-9/12 mx-auto my-8 mb-16">

                <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-5">

                    {/* LEFT SIDE */}
                    <div className="flex flex-col gap-5">

                        {/* ORDER SUMMARY */}
                        <div className="bg-white border border-[#E8E7E3] rounded-lg p-4">

                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-base font-semibold text-[#302447]">
                                    Order Summary
                                </h2>

                                <span className="text-[10px] bg-[#587795]/10 text-[#587795] px-3 py-1 rounded-full">
                                    Ticket details
                                </span>
                            </div>

                            {/* EVENT INFORMATION */}
                            <div className="flex gap-4 pb-4 border-b border-[#E8E7E3]">

                                <img
                                    src={event.image || eventPoster}
                                    alt={event.title}
                                    onError={e => {
                                        e.currentTarget.src = eventPoster;
                                    }}
                                    className="w-16 h-20 object-cover rounded-md"
                                />

                                <div className="flex flex-col justify-center gap-1 min-w-0">

                                    <h3 className="font-semibold text-[#302447] text-sm">
                                        {event.title}
                                    </h3>

                                    <p className="text-xs text-[#777777]">
                                        <i className="fa-solid fa-location-dot mr-1" />
                                        {event.venue}, {event.location}
                                    </p>

                                    <p className="text-xs text-[#777777]">
                                        <i className="fa-regular fa-calendar mr-1" />
                                        {formatDate(event.eventDate)}
                                    </p>

                                </div>
                            </div>

                            {/* TICKET DETAILS */}
                            <div className="flex flex-col gap-4 py-4 border-b border-[#E8E7E3]">

                                <div className="flex justify-between items-start gap-3">

                                    <div>
                                        <p className="text-[10px] text-[#999999] mb-1">
                                            TICKET TYPE
                                        </p>

                                        <p className="text-sm font-medium text-[#302447]">
                                            {ticket.name}
                                        </p>
                                    </div>

                                    <div className="text-right">
                                        <p className="text-[10px] text-[#999999] mb-1">
                                            QUANTITY
                                        </p>

                                        <p className="text-sm font-medium text-[#302447]">
                                            {quantity}
                                        </p>
                                    </div>
                                </div>

                                <div>
                                    <p className="text-[10px] text-[#999999] mb-2">
                                        {hasAssignedSeats ? "SELECTED SEATS" : "ADMISSION TYPE"}
                                    </p>

                                    {hasAssignedSeats ? (
                                        <div className="flex flex-wrap gap-2">
                                            {seats.map(seat => (
                                                <span
                                                    key={seat.id}
                                                    className="bg-[#587795]/10 text-[#587795] rounded px-3 py-1 text-xs font-medium"
                                                >
                                                    {seat.id}
                                                </span>
                                            ))}
                                        </div>
                                    ) : (
                                        <span className="inline-block bg-[#F5F5F2] text-[#777777] rounded px-3 py-1 text-xs">
                                            General admission
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* PRICE BREAKDOWN */}
                            <div className="flex flex-col gap-3 py-4">

                                <div className="flex justify-between items-center">
                                    <p className="text-xs text-[#777777]">
                                        Ticket price ({quantity} × {formatPrice(ticket.price)})
                                    </p>

                                    <p className="text-sm text-[#424B56]">
                                        {formatPrice(ticketTotal)}
                                    </p>
                                </div>

                                <div className="flex justify-between items-center">
                                    <p className="text-xs text-[#777777]">
                                        Seat surcharge
                                    </p>

                                    <p className="text-sm text-[#424B56]">
                                        {formatPrice(seatSurcharge)}
                                    </p>
                                </div>

                                <div className="flex justify-between items-center">
                                    <p className="text-xs text-[#777777]">
                                        Service fee
                                    </p>

                                    <p className="text-sm text-[#424B56]">
                                        {formatPrice(serviceFee)}
                                    </p>
                                </div>

                            </div>

                            {/* FINAL TOTAL */}
                            <div className="flex justify-between items-center border-t border-[#E8E7E3] pt-4">

                                <div>
                                    <p className="text-sm font-semibold text-[#302447]">
                                        Total Payable
                                    </p>

                                    <p className="text-[10px] text-[#999999] mt-1">
                                        Inclusive of all charges
                                    </p>
                                </div>

                                <p className="text-xl font-bold text-[#587795]">
                                    {formatPrice(total)}
                                </p>
                            </div>

                        </div>

                        {/* PAYMENT METHOD */}
                        <div className="bg-white border border-[#E8E7E3] rounded-lg p-4">

                            <h2 className="text-base font-semibold text-[#302447] mb-1">
                                Payment Method
                            </h2>

                            <p className="text-xs text-[#999999] mb-4">
                                Available payment options through SSLCommerz.
                            </p>

                            <div className="flex flex-col gap-3">

                                {/* BKASH */}
                                <div className="border border-[#E8E7E3] rounded-lg p-3 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-9 h-9 rounded-lg bg-[#E2136E]/10 flex items-center justify-center">
                                            <i className="fa-solid fa-wallet text-[#E2136E]" />
                                        </div>

                                        <div>
                                            <p className="text-sm font-medium text-[#302447]">
                                                bKash
                                            </p>
                                            <p className="text-[10px] text-[#999999]">
                                                Mobile banking
                                            </p>
                                        </div>
                                    </div>

                                    <i className="fa-solid fa-check-circle text-[#587795]" />
                                </div>

                                {/* NAGAD */}
                                <div className="border border-[#E8E7E3] rounded-lg p-3 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-9 h-9 rounded-lg bg-[#F7941D]/10 flex items-center justify-center">
                                            <i className="fa-solid fa-mobile-screen text-[#F7941D]" />
                                        </div>

                                        <div>
                                            <p className="text-sm font-medium text-[#302447]">
                                                Nagad
                                            </p>
                                            <p className="text-[10px] text-[#999999]">
                                                Mobile banking
                                            </p>
                                        </div>
                                    </div>

                                    <i className="fa-solid fa-check-circle text-[#587795]" />
                                </div>

                                {/* CARD */}
                                <div className="border border-[#E8E7E3] rounded-lg p-3 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-9 h-9 rounded-lg bg-[#587795]/10 flex items-center justify-center">
                                            <i className="fa-solid fa-credit-card text-[#587795]" />
                                        </div>

                                        <div>
                                            <p className="text-sm font-medium text-[#302447]">
                                                Credit / Debit Card
                                            </p>
                                            <p className="text-[10px] text-[#999999]">
                                                Visa / Mastercard
                                            </p>
                                        </div>
                                    </div>

                                    <i className="fa-solid fa-check-circle text-[#587795]" />
                                </div>

                            </div>

                            {/* PAYMENT NOTICE */}
                            <div className="flex items-start gap-2 mt-4 bg-[#F5F5F2] border border-[#E8E7E3] rounded-lg p-3">

                                <i className="fa-solid fa-circle-info text-[#B18D58] mt-0.5" />

                                <p className="text-[10px] text-[#777777] leading-5">
                                    You will be redirected to the secure SSLCommerz checkout page.
                                    Select bKash, Nagad, or card payment there.
                                </p>
                            </div>

                        </div>
                    </div>

                    {/* RIGHT SIDE */}
                    <div className="flex flex-col gap-5">

                        {/* PAYMENT DETAILS */}
                        <div className="bg-white border border-[#E8E7E3] rounded-lg p-4">

                            <h2 className="text-base font-semibold text-[#302447] mb-2">
                                Payment Details
                            </h2>

                            <p className="text-xs text-[#999999] mb-4">
                                Confirm your ticket details before proceeding.
                            </p>

                            <div className="flex flex-col gap-4">

                                <div className="flex justify-between text-xs">
                                    <span className="text-[#999999]">
                                        Payment gateway
                                    </span>

                                    <span className="font-medium text-[#302447]">
                                        SSLCommerz
                                    </span>
                                </div>

                                <div className="flex justify-between text-xs">
                                    <span className="text-[#999999]">
                                        Number of tickets
                                    </span>

                                    <span className="font-medium text-[#302447]">
                                        {quantity}
                                    </span>
                                </div>

                                <div className="flex justify-between text-xs">
                                    <span className="text-[#999999]">
                                        {hasAssignedSeats ? "Selected seats" : "Admission"}
                                    </span>

                                    <span className="font-medium text-[#302447]">
                                        {hasAssignedSeats ? seats.length : "General"}
                                    </span>
                                </div>

                            </div>

                            <div className="border-t border-[#E8E7E3] mt-5 pt-5">
                                <div className="flex justify-between items-center">
                                    <span className="text-sm font-semibold text-[#302447]">
                                        Amount to pay
                                    </span>

                                    <span className="text-lg font-bold text-[#587795]">
                                        {formatPrice(total)}
                                    </span>
                                </div>
                            </div>

                            {/* ERROR MESSAGE */}
                            {error && (
                                <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-3">
                                    <p className="text-xs text-red-600 leading-5">
                                        <i className="fa-solid fa-circle-exclamation mr-1" />
                                        {error}
                                    </p>
                                </div>
                            )}

                            {/* PAY BUTTON */}
                            <button
                                type="button"
                                onClick={makePayment}
                                disabled={processing}
                                className="w-full bg-[#587795] hover:bg-[#45647F] text-white rounded-full py-3 mt-6 text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {processing ? (
                                    <>
                                        <i className="fa-solid fa-spinner fa-spin mr-2" />
                                        Connecting to payment gateway...
                                    </>
                                ) : (
                                    <>
                                        <i className="fa-solid fa-lock mr-2" />
                                        Pay {formatPrice(total)}
                                    </>
                                )}
                            </button>

                            <p className="text-center text-[10px] text-[#999999] mt-3">
                                <i className="fa-solid fa-shield-halved mr-1" />
                                Secure SSLCommerz checkout
                            </p>

                        </div>

                        {/* SUPPORT */}
                        <div className="bg-white border border-[#E8E7E3] rounded-lg p-4">

                            <div className="flex items-center gap-2 mb-2">
                                <i className="fa-regular fa-circle-question text-[#B18D58]" />

                                <h3 className="text-sm font-semibold text-[#302447]">
                                    Need help?
                                </h3>
                            </div>

                            <p className="text-xs text-[#777777] leading-6">
                                If you have any issues with your tickets or payment,
                                please contact our support team.
                            </p>

                            <a
                                href="mailto:support@shiguang.com"
                                className="text-xs text-[#587795] font-medium mt-3 inline-block hover:underline"
                            >
                                Contact Support
                                <i className="fa-solid fa-arrow-right ml-1" />
                            </a>

                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Payment;