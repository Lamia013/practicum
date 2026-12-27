
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import QRCode from "qrcode";

interface Ticket {
    _id: string;
    event?: {
        _id?: string;
        title?: string;
        image?: string;
        eventDate?: string;
        venue?: string;
        location?: string;
    } | null;
    ticketType: string;
    seat?: string;
    price: number;
    qrToken?: string;
    status: string;
    date?: string;
    createdAt?: string;
}

interface FeedbackEntry {
    _id: string;
    event: string;
    rating: number;
    comment: string;
    date: string;
}

interface HistoryProps {
    bookings: Ticket[];
    formatPrice: (price: number) => string;
}

const API_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

// ================= BANGLADESH DATE HELPER =================

function getBangladeshDateKey(date: Date): string {
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Dhaka",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(date);

    const year = parts.find(p => p.type === "year")?.value || "";
    const month = parts.find(p => p.type === "month")?.value || "";
    const day = parts.find(p => p.type === "day")?.value || "";

    return `${year}-${month}-${day}`;
}

function isEventOver(eventDate?: string): boolean {
    if (!eventDate) return false;

    const date = new Date(eventDate);

    if (Number.isNaN(date.getTime())) return false;

    return (
        getBangladeshDateKey(new Date()) >
        getBangladeshDateKey(date)
    );
}

// ================= QR CODE =================

function TicketQR({ qrToken }: { qrToken?: string }) {
    const [qrImage, setQrImage] = useState("");

    useEffect(() => {
        if (!qrToken) {
            setQrImage("");
            return;
        }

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

// ================= HISTORY =================

function History({ bookings, formatPrice }: HistoryProps) {
    const [feedbacks, setFeedbacks] = useState<FeedbackEntry[]>([]);
    const [loadingFeedback, setLoadingFeedback] = useState(true);

    const [selectedEvent, setSelectedEvent] = useState<{
        id: string;
        title: string;
    } | null>(null);

    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState("");

    const [submitting, setSubmitting] = useState(false);
    const [feedbackMessage, setFeedbackMessage] = useState("");
    const [feedbackError, setFeedbackError] = useState("");

    // ================= LOAD FEEDBACK =================

    useEffect(() => {
        const loadFeedback = async () => {
            const token = localStorage.getItem("token");

            if (!token) {
                setLoadingFeedback(false);
                return;
            }

            try {
                const response = await fetch(
                    `${API_URL}/api/feedback/my`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        },
                        cache: "no-store"
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Could not load feedback."
                    );
                }

                setFeedbacks(data.feedbacks || []);
            } catch (error) {
                console.error("Feedback loading failed:", error);
            } finally {
                setLoadingFeedback(false);
            }
        };

        loadFeedback();
    }, []);

    // ================= CHECK EXISTING FEEDBACK =================

    const hasSubmittedFeedback = (eventId?: string) => {
        if (!eventId) return false;

        return feedbacks.some(
            feedback => String(feedback.event) === String(eventId)
        );
    };

    // ================= OPEN FEEDBACK FORM =================

    const openFeedback = (eventId: string, title: string) => {
        setSelectedEvent({ id: eventId, title });
        setRating(5);
        setComment("");
        setFeedbackMessage("");
        setFeedbackError("");
    };

    // ================= SUBMIT FEEDBACK =================

    const handleSubmitFeedback = async () => {
        if (!selectedEvent) return;

        if (comment.trim().length < 3) {
            setFeedbackError(
                "Please write at least 3 characters."
            );
            return;
        }

        if (comment.trim().length > 1000) {
            setFeedbackError(
                "Your comment cannot exceed 1000 characters."
            );
            return;
        }

        const token = localStorage.getItem("token");

        if (!token) {
            setFeedbackError("Please log in first.");
            return;
        }

        try {
            setSubmitting(true);
            setFeedbackError("");

            const response = await fetch(
                `${API_URL}/api/feedback`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        eventId: selectedEvent.id,
                        rating,
                        comment: comment.trim()
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to submit feedback."
                );
            }

            setFeedbacks(previous => [
                ...previous,
                data.feedback
            ]);

            setFeedbackMessage(
                "Your feedback has been submitted successfully."
            );

            setSelectedEvent(null);
            setComment("");
            setRating(5);

        } catch (error) {
            setFeedbackError(
                error instanceof Error
                    ? error.message
                    : "Something went wrong."
            );
        } finally {
            setSubmitting(false);
        }
    };

    // ================= RENDER =================

    return (
        <div className="space-y-5">

            {bookings.map((ticket) => {
                const eventId = ticket.event?._id;
                const eventTitle = ticket.event?.title || "Event";

                const eventFinished = isEventOver(
                    ticket.event?.eventDate
                );

                const submitted = hasSubmittedFeedback(eventId);

                const canGiveFeedback =
                    ticket.status === "Confirmed" &&
                    eventFinished &&
                    Boolean(eventId) &&
                    !loadingFeedback &&
                    !submitted;

                return (
                    <div
                        key={ticket._id}
                        className="border border-[#E8E7E3] rounded-xl overflow-hidden"
                    >

                        <div className="flex flex-col md:flex-row">

                            {/* ================= EVENT INFORMATION ================= */}

                            <div className="flex-1 p-5 min-w-0">

                                {/* Clickable event title */}
                                {eventId ? (
                                    <Link
                                        to={`/event/${eventId}`}
                                        className="group inline-flex items-center gap-2"
                                    >
                                        <h3 className="text-lg font-semibold text-[#302B43] group-hover:text-[#587795] transition">
                                            {eventTitle}
                                        </h3>

                                        <i className="fa-solid fa-arrow-up-right-from-square text-xs text-[#B18D58] opacity-0 group-hover:opacity-100 transition" />
                                    </Link>
                                ) : (
                                    <h3 className="text-lg font-semibold text-[#302B43]">
                                        {eventTitle}
                                    </h3>
                                )}

                                {/* Clickable event poster */}
                                {eventId && ticket.event?.image && (
                                    <Link
                                        to={`/event/${eventId}`}
                                        className="block mt-4 w-full max-w-[180px] h-28 overflow-hidden rounded-lg bg-[#F3F5F5]"
                                    >
                                        <img
                                            src={ticket.event.image}
                                            alt={eventTitle}
                                            className="w-full h-full object-cover hover:scale-105 transition duration-300"
                                        />
                                    </Link>
                                )}

                                <p className="text-xs text-[#999] mt-3">
                                    Ticket ID: {ticket._id}
                                </p>

                                <div className="mt-5 space-y-2 text-sm">

                                    <p>
                                        <span className="text-[#999]">
                                            Ticket type:
                                        </span>{" "}
                                        {ticket.ticketType}
                                    </p>

                                    <p>
                                        <span className="text-[#999]">
                                            Seat:
                                        </span>{" "}
                                        {ticket.seat || "General admission"}
                                    </p>

                                    <p>
                                        <span className="text-[#999]">
                                            Event date:
                                        </span>{" "}
                                        {ticket.event?.eventDate
                                            ? new Date(
                                                ticket.event.eventDate
                                            ).toLocaleDateString("en-GB", {
                                                timeZone: "Asia/Dhaka"
                                            })
                                            : "N/A"}
                                    </p>

                                    <p>
                                        <span className="text-[#999]">
                                            Venue:
                                        </span>{" "}
                                        {ticket.event?.venue ||
                                            ticket.event?.location ||
                                            "N/A"}
                                    </p>

                                    <p>
                                        <span className="text-[#999]">
                                            Price:
                                        </span>{" "}
                                        <span className="font-semibold text-[#424B56]">
                                            {formatPrice(ticket.price)}
                                        </span>
                                    </p>

                                </div>

                                {/* ================= STATUS AND FEEDBACK ================= */}

                                <div className="flex flex-wrap items-center gap-2 mt-5">

                                    <span
                                        className={`inline-block px-3 py-1.5 rounded-full text-xs font-semibold ${
                                            ticket.status === "Confirmed"
                                                ? "bg-[#E4F2E9] text-[#43815C]"
                                                : ticket.status === "Cancelled"
                                                    ? "bg-[#FBE7E5] text-[#BB625A]"
                                                    : "bg-[#FBF2D9] text-[#A27D31]"
                                        }`}
                                    >
                                        {ticket.status}
                                    </span>

                                    {submitted && (
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#E4F2E9] text-[#43815C]">
                                            <i className="fa-solid fa-circle-check" />
                                            Feedback Submitted
                                        </span>
                                    )}

                                    {canGiveFeedback && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                openFeedback(
                                                    eventId!,
                                                    eventTitle
                                                )
                                            }
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#EEF1F3] text-[#587795] hover:bg-[#587795] hover:text-white transition"
                                        >
                                            <i className="fa-regular fa-star" />
                                            Give Feedback
                                        </button>
                                    )}

                                </div>

                                {/* View event details link */}
                                {eventId && (
                                    <Link
                                        to={`/event/${eventId}`}
                                        className="inline-flex items-center gap-2 mt-5 text-xs font-semibold text-[#587795] hover:text-[#B18D58] transition"
                                    >
                                        View Event Details
                                        <i className="fa-solid fa-arrow-right" />
                                    </Link>
                                )}

                            </div>

                            {/* ================= QR CODE ================= */}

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
                );
            })}

            {/* ================= FEEDBACK MODAL ================= */}

            {selectedEvent && (
                <div
                    className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4"
                    onClick={() => {
                        if (!submitting) {
                            setSelectedEvent(null);
                            setFeedbackError("");
                        }
                    }}
                >

                    <div
                        className="bg-white w-full max-w-md rounded-xl shadow-2xl overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >

                        {/* Modal header */}
                        <div className="px-6 py-5 border-b border-[#E8E7E3] flex items-center justify-between">

                            <div>
                                <h2 className="text-lg font-semibold text-[#302B43]">
                                    Event Feedback
                                </h2>

                                <p className="text-xs text-[#999] mt-1">
                                    Share your experience with us.
                                </p>
                            </div>

                            <button
                                type="button"
                                disabled={submitting}
                                onClick={() => {
                                    setSelectedEvent(null);
                                    setFeedbackError("");
                                }}
                                className="text-[#999] hover:text-[#C65F5F] transition"
                            >
                                <i className="fa-solid fa-xmark text-lg" />
                            </button>

                        </div>

                        {/* Modal content */}
                        <div className="p-6">

                            <h3 className="font-semibold text-[#302B43] text-sm">
                                {selectedEvent.title}
                            </h3>

                            <p className="text-xs text-[#999] mt-1">
                                How was your event experience?
                            </p>

                            {/* Star rating */}
                            <div className="mt-6">

                                <label className="block text-xs font-semibold text-[#777] mb-3">
                                    YOUR RATING
                                </label>

                                <div className="flex items-center gap-2">

                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <button
                                            key={star}
                                            type="button"
                                            disabled={submitting}
                                            onClick={() => setRating(star)}
                                            className="text-3xl transition hover:scale-110"
                                            aria-label={`Rate ${star} out of 5`}
                                        >
                                            <i
                                                className={`fa-star ${
                                                    star <= rating
                                                        ? "fa-solid text-[#B18D58]"
                                                        : "fa-regular text-[#D6D6D6]"
                                                }`}
                                            />
                                        </button>
                                    ))}

                                </div>

                                <p className="text-xs text-[#999] mt-2">
                                    {rating === 5
                                        ? "Excellent!"
                                        : rating === 4
                                            ? "Very Good"
                                            : rating === 3
                                                ? "Good"
                                                : rating === 2
                                                    ? "Fair"
                                                    : "Poor"}
                                </p>

                            </div>

                            {/* Comment */}
                            <div className="mt-6">

                                <label className="block text-xs font-semibold text-[#777] mb-2">
                                    YOUR COMMENTS
                                </label>

                                <textarea
                                    value={comment}
                                    onChange={(e) =>
                                        setComment(e.target.value)
                                    }
                                    maxLength={1000}
                                    rows={5}
                                    placeholder="Tell us what you liked or what could be improved..."
                                    disabled={submitting}
                                    className="w-full border border-[#E3E3E0] rounded-lg p-3 text-sm text-[#424B56] outline-none resize-none focus:border-[#587795] transition"
                                />

                                <p className="text-[10px] text-[#AAA] text-right mt-1">
                                    {comment.length}/1000
                                </p>

                            </div>

                            {/* Error */}
                            {feedbackError && (
                                <div className="mt-4 bg-[#FBEDEC] text-[#BB625A] rounded-md px-4 py-3 text-xs">
                                    <i className="fa-solid fa-circle-exclamation mr-2" />
                                    {feedbackError}
                                </div>
                            )}

                            {/* Submit */}
                            <button
                                type="button"
                                onClick={handleSubmitFeedback}
                                disabled={
                                    submitting ||
                                    comment.trim().length < 3
                                }
                                className="w-full mt-5 bg-[#587795] hover:bg-[#466580] text-white py-3 rounded-md text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {submitting
                                    ? "Submitting..."
                                    : "Submit Feedback"}
                            </button>

                            <p className="text-[10px] text-[#AAA] text-center mt-3">
                                You can submit feedback only once per event.
                            </p>

                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}

export default History;
