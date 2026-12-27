
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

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

const isEventExpired = (eventDate: string) => {
    const eventDay = new Date(eventDate);
    const today = new Date();

    eventDay.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    return eventDay < today;
};
function EventDetails() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const isLoggedIn = !!localStorage.getItem("token");
    const [event, setEvent] = useState<EventData | null>(null);
    const [recommendations, setRecommendations] = useState<EventData[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [selectedTicket, setSelectedTicket] = useState(0);
    const [quantity, setQuantity] = useState(1);
    const [activeTab, setActiveTab] = useState("eventDetails");

    const API = import.meta.env.VITE_API_URL;

    useEffect(() => {
        const fetchEvent = async () => {
            try {
                const response = await fetch(`${API}/api/events/${id}`);

                if (!response.ok) {
                    throw new Error("Failed to load event");
                }

                const data = await response.json();
                setEvent(data.event);
            } catch (err) {
                setError("Unable to load event information.");
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        if (id) fetchEvent();
    }, [id, API]);

    // Fetch recommended events
    useEffect(() => {
        const fetchRecommendations = async () => {
            try {
                const response = await fetch(`${API}/api/events`);

                if (!response.ok) return;

                const data = await response.json();

                const events: EventData[] = Array.isArray(data)
                    ? data
                    : data.events || [];

                setRecommendations(
                    events.filter((item) => item._id !== id).slice(0, 6)
                );
            } catch (err) {
                console.error("Unable to load recommendations:", err);
            }
        };

        fetchRecommendations();
    }, [id, API]);

    if (loading) {
        return (
            <div className="text-center py-20 text-[#777777]">
                Loading event...
            </div>
        );
    }

    if (error || !event) {
        return (
            <div className="text-center py-20 text-red-500">
                {error || "Event not found."}
            </div>
        );
    }

    const tickets = event.ticketTypes || [];
    const ticket = tickets[selectedTicket];
    const total = ticket ? ticket.price * quantity : 0;

    const changeQuantity = (amount: number) => {
        if (!ticket) return;

        setQuantity((current) =>
            Math.min(
                6,
                ticket.quantity,
                Math.max(1, current + amount)
            )
        );
    };

    const handleTicketSelection = (index: number) => {
        if (tickets[index].quantity > 0) {
            setSelectedTicket(index);
            setQuantity(1);
        }
    };

    const handleBooking = () => {
        if (!isLoggedIn) {
            navigate("/authentication");
            return;
        }
        if (!ticket || ticket.quantity <= 0) return;

        navigate("/seat-selection", {
            state: {
                event,
                ticket,
                quantity,
                ticketTotal: total
            }
        });
    };

    const formatDate = (date: string) => {
        return new Date(date).toLocaleString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    const tabs = [
        { id: "eventDetails", label: "Event Details" },
        { id: "purchaseInstructions", label: "Ticket Purchase Instructions" },
        { id: "thingsToFollow", label: "Things to follow" }
    ];

    return (
        <div className="w-11/12 mx-auto text-[#424B56]">

            <div className="grid grid-cols-1 lg:grid-cols-[5fr_2fr] gap-2">

                {/* MAIN EVENT INFORMATION */}
                <div className="border border-[#E8E7E3] p-4">

                    <div className="flex flex-col md:flex-row items-start gap-4 mt-2">

                        {/* Event poster */}
                        <div className="w-full md:w-64 md:h-80 shrink-0">
                            <img
                                src={event.image}
                                alt={event.title}
                                className="w-full h-full object-cover rounded-sm"
                            />
                        </div>

                        {/* Event information */}
                        <div className="flex-1 min-w-0 flex flex-col gap-3">

                            {/* Title and details */}
                            <div className="flex flex-col gap-1">

                                <span className="bg-[#B18D58] text-white text-[9px] px-2 py-0.5 rounded-sm w-fit">
                                    {event.category}
                                </span>

                                <h2 className="text-base font-semibold text-[#302447] leading-5">
                                    {event.title}
                                </h2>

                                <div className="text-[11px] text-[#777777] flex flex-col gap-1 mt-1">

                                    <p>
                                        <span className="text-[#424B56]">
                                            Time:
                                        </span>{" "}
                                        {formatDate(event.eventDate)}
                                    </p>

                                    <p>
                                        <span className="text-[#424B56]">
                                            Venue:
                                        </span>{" "}
                                        {event.venue}
                                        <i className="fa-solid fa-location-dot text-[#B18D58] ml-1" />
                                    </p>

                                    <p>
                                        <span className="text-[#424B56]">
                                            Location:
                                        </span>{" "}
                                        {event.location}
                                    </p>

                                </div>
                            </div>

                            {/* Area tags */}
                            <div className="flex flex-wrap gap-1.5 items-center text-[9px]">

                                <span className="text-[#777777] mr-1">
                                    Area
                                </span>

                                {event.location
                                    .split(",")
                                    .map((area, index) => (
                                        <span
                                            key={index}
                                            className="border border-[#E8E7E3] px-2 py-1 rounded-sm"
                                        >
                                            {area.trim()}
                                        </span>
                                    ))}

                            </div>

                            {/* Local time */}
                            <p className="text-[9px] text-[#AAAAAA]">
                                <i className="fa-regular fa-clock mr-1" />
                                All show times are local time
                            </p>

                            {/* Available dates */}
                            <div className="flex flex-col sm:flex-row gap-2">

                                <p className="text-[11px] font-medium shrink-0">
                                    Available Dates
                                </p>

                                <div className="flex flex-col gap-1.5">

                                    <div className="border border-[#B18D58] bg-[#B18D58]/5 px-3 py-1.5 rounded-sm text-[10px] text-[#B18D58]">
                                        {formatDate(event.eventDate)}
                                        <i className="fa-solid fa-circle-check ml-1" />
                                    </div>

                                </div>
                            </div>

                            {/* Ticket selection */}
                            <div className="flex flex-col sm:flex-row gap-2">

                                <p className="text-[11px] font-medium shrink-0">
                                    Tickets
                                </p>

                                <div className="flex flex-col gap-1.5 w-full">

                                    {tickets.map((item, index) => (
                                        <div
                                            key={index}
                                            onClick={() => handleTicketSelection(index)}
                                            className={`border px-3 py-1.5 rounded-sm flex justify-between items-center gap-2 ${item.quantity > 0
                                                ? "cursor-pointer hover:border-[#B18D58]"
                                                : "bg-gray-50 opacity-60 cursor-not-allowed"
                                                } ${selectedTicket === index
                                                    ? "border-[#B18D58] bg-[#B18D58]/5"
                                                    : "border-[#E8E7E3]"
                                                }`}
                                        >

                                            <div className="flex items-center gap-2 min-w-0">

                                                <i
                                                    className={`fa-${item.quantity <= 0
                                                        ? "solid fa-circle-xmark text-gray-400"
                                                        : selectedTicket === index
                                                            ? "solid fa-circle-check text-[#B18D58]"
                                                            : "regular fa-circle text-[#AAAAAA]"
                                                        } text-[11px]`}
                                                />

                                                <p className="text-[10px] leading-4">
                                                    {item.name}
                                                </p>

                                            </div>

                                            <div className="text-right shrink-0">

                                                <p className="text-[10px] font-semibold text-[#B18D58]">
                                                    ৳{item.price}
                                                </p>

                                                {item.quantity <= 0 && (
                                                    <p className="text-[8px] text-red-400">
                                                        Sold Out
                                                    </p>
                                                )}

                                            </div>

                                        </div>
                                    ))}

                                    {tickets.length === 0 && (
                                        <p className="text-xs text-gray-400">
                                            No tickets available.
                                        </p>
                                    )}

                                </div>
                            </div>

                            {/* Quantity and total */}
                            {ticket && (
                                <div className="flex flex-wrap justify-between items-center gap-3">

                                    <div className="flex flex-col justify-between py-2">

                                        <div className="flex flex-wrap items-center gap-3">

                                            <p className="text-[11px]">
                                                Quantity
                                            </p>

                                            <button
                                                onClick={() => changeQuantity(-1)}
                                                disabled={quantity <= 1}
                                                className="w-6 h-6 bg-gray-100 text-gray-500 hover:bg-gray-200 rounded-sm text-xs disabled:opacity-40"
                                            >
                                                <i className="fa-solid fa-minus" />
                                            </button>

                                            <p className="text-[11px] font-medium">
                                                {quantity}
                                            </p>

                                            <button
                                                onClick={() => changeQuantity(1)}
                                                disabled={
                                                    quantity >= 6 ||
                                                    quantity >= ticket.quantity
                                                }
                                                className="w-6 h-6 bg-gray-100 text-gray-500 hover:bg-gray-200 rounded-sm text-xs disabled:opacity-40"
                                            >
                                                <i className="fa-solid fa-plus" />
                                            </button>

                                            <p className="text-[9px] text-[#999999]">
                                                Each order is limited to 6 pieces.
                                            </p>

                                        </div>

                                        <div className="flex flex-wrap items-center gap-3 mt-2">

                                            <p className="text-[11px]">
                                                Total
                                            </p>

                                            <p className="text-base font-bold text-[#B18D58]">
                                                ৳{total.toFixed(2)}
                                            </p>

                                            <p className="text-[9px] text-[#999999]">
                                                Download app to see if you can enjoy the benefits.
                                            </p>

                                        </div>

                                    </div>

                                    {/* Book button */}
                                    <div className="flex items-center justify-center">

                                        <button
                                            onClick={handleBooking}
                                            disabled={ticket.quantity <= 0 || isEventExpired(event.eventDate)}
                                            className="bg-[#587795] hover:bg-[#45647F] text-white px-5 py-3 rounded-full transition duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            <i className="fa-solid fa-ticket mr-1" />
                                            {isEventExpired(event.eventDate) ? "Event Ended" : "Book"}
                                        </button>

                                    </div>

                                </div>
                            )}

                        </div>
                    </div>

                    {/* EVENT INFORMATION TABS */}
                    <div className="border border-[#E8E7E3] mt-8 overflow-hidden">

                        <div className="flex items-center gap-8 px-6 border-b border-[#E8E7E3] overflow-x-auto">

                            {tabs.map((tab) => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`info-tab shrink-0 py-4 text-sm border-b-2 transition-colors duration-300 ${activeTab === tab.id
                                        ? "font-semibold text-[#587795] border-[#B18D58]"
                                        : "font-medium text-[#999999] border-transparent hover:text-[#587795]"
                                        }`}
                                >
                                    {tab.label}
                                </button>
                            ))}

                        </div>

                        {/* TAB CONTENT */}
                        <div className="px-6 py-6">

                            {/* Event details */}
                            {activeTab === "eventDetails" && (
                                <div className="space-y-5">

                                    <h3 className="text-base font-semibold text-[#302447] mb-4">
                                        Event Details
                                    </h3>

                                    <p className="text-sm text-[#777777] leading-6 whitespace-pre-line">
                                        {event.description}
                                    </p>

                                </div>
                            )}

                            {/* Purchase instructions */}
                            {activeTab === "purchaseInstructions" && (
                                <div className="space-y-5">

                                    <h3 className="text-base font-semibold text-[#302447]">
                                        Ticket Purchase Instructions
                                    </h3>

                                    <div className="space-y-1">
                                        <h4 className="text-sm font-medium text-[#424B56]">
                                            Purchase restriction rules
                                        </h4>

                                        <p className="text-sm text-[#777777] leading-6">
                                            A maximum of 6 tickets can be purchased per order.
                                        </p>
                                    </div>

                                    <div className="border-t border-[#E8E7E3]" />

                                    <div className="space-y-1">
                                        <h4 className="text-sm font-medium text-[#424B56]">
                                            Refund / Exchange Rules
                                        </h4>

                                        <p className="text-sm text-[#777777] leading-6">
                                            Refunds and exchanges depend on the event's published policy.
                                            Please check the policy before purchasing.
                                        </p>
                                    </div>

                                    <div className="border-t border-[#E8E7E3]" />

                                    <div className="space-y-1">
                                        <h4 className="text-sm font-medium text-[#424B56]">
                                            Delivery Information
                                        </h4>

                                        <p className="text-sm text-[#777777] leading-6">
                                            Your electronic ticket will be available after successful payment.
                                        </p>
                                    </div>

                                    <div className="border-t border-[#E8E7E3]" />

                                    <div className="space-y-1">
                                        <h4 className="text-sm font-medium text-[#424B56]">
                                            Admission Rules
                                        </h4>

                                        <p className="text-sm text-[#777777] leading-6">
                                            Present your electronic ticket and scan its unique QR code at the entrance.
                                        </p>
                                    </div>

                                    <div className="border-t border-[#E8E7E3]" />

                                    <div className="space-y-1">
                                        <h4 className="text-sm font-medium text-[#424B56]">
                                            Invoice Instructions
                                        </h4>

                                        <p className="text-sm text-[#777777] leading-6">
                                            Invoice details will be available after purchase if supported by the booking system.
                                        </p>
                                    </div>

                                </div>
                            )}

                            {/* Things to follow */}
                            {activeTab === "thingsToFollow" && (
                                <div className="space-y-5">

                                    <h3 className="text-base font-semibold text-[#302447]">
                                        Things to follow
                                    </h3>

                                    <div className="bg-[#F5F5F2] rounded-lg p-4 space-y-3">

                                        <div className="flex items-center gap-2">

                                            <i className="fa-solid fa-circle-info text-[#B18D58]" />

                                            <h4 className="text-sm font-semibold text-[#424B56]">
                                                Warm Tips
                                            </h4>

                                        </div>

                                        <div className="space-y-3 text-sm text-[#777777] leading-6">

                                            <p>
                                                <span className="font-medium text-[#424B56]">1.</span>{" "}
                                                Please plan your itinerary in advance and make appropriate preparations before purchasing to avoid affecting your viewing experience.
                                            </p>

                                            <p>
                                                <span className="font-medium text-[#424B56]">2.</span>{" "}
                                                If the event is postponed or cancelled, check the official event notification for further instructions.
                                            </p>

                                        </div>

                                    </div>

                                    <div className="flex items-start gap-3 border border-[#E8E7E3] rounded-lg p-4">

                                        <i className="fa-solid fa-bell text-[#B18D58] mt-1" />

                                        <div className="space-y-1">

                                            <h4 className="text-sm font-medium text-[#424B56]">
                                                Before attending
                                            </h4>

                                            <p className="text-sm text-[#777777] leading-6">
                                                Please check your selected event date, ticket details, and admission requirements before arriving at the venue.
                                            </p>

                                        </div>

                                    </div>

                                </div>
                            )}

                        </div>
                    </div>

                </div>

                {/* RIGHT SIDE INFORMATION */}
                <div className="border border-[#E8E7E3] px-4 py-4 h-fit">

                    <div className="border border-[#E8E7E3]">

                        <div className="bg-[#F5F5F2]">

                            <div className="py-3 px-2 flex flex-col gap-3">

                                {/* Refund policy */}
                                <div className="flex gap-2">

                                    <i className="fa-solid fa-circle-xmark text-[#B18D58]" />

                                    <div>

                                        <p className="text-sm font-semibold text-[#424B56]">
                                            No Refund Policy
                                        </p>

                                        <p className="text-xs leading-5 text-[#999999]">
                                            Refunds and exchanges depend on the event's published policy.
                                        </p>

                                    </div>

                                </div>

                                {/* Entry information */}
                                <div className="flex gap-2">

                                    <i className="fa-solid fa-circle-check text-[#B18D58]" />

                                    <div>

                                        <p className="text-sm font-semibold text-[#424B56]">
                                            E-Ticket Entry
                                        </p>

                                        <p className="text-xs leading-5 text-[#999999]">
                                            Your electronic ticket will contain a unique QR code. Present it at the entrance for verification.
                                        </p>

                                    </div>

                                </div>

                                {/* Invoice */}
                                <div className="flex gap-2">

                                    <i className="fa-solid fa-circle-check text-[#B18D58]" />

                                    <div>

                                        <p className="text-sm font-semibold text-[#424B56]">
                                            Electronic Invoice
                                        </p>

                                        <p className="text-xs leading-5 text-[#999999]">
                                            Electronic invoices can be requested through your order details after completing your purchase.
                                        </p>

                                    </div>

                                </div>

                                {/* Booking QR */}
                                <div className="bg-white">

                                    <div className="border border-[#E8E7E3] flex items-center text-justify leading-3">

                                        <p className="text-[10px] text-[#999999] px-2">
                                            Scan the QR code with your mobile phone for a convenient ticket booking experience.
                                        </p>

                                        <img
                                            src="/assets/react.svg"
                                            alt="Booking QR Code"
                                            className="w-28 h-28 border border-[#E8E7E3]"
                                        />

                                    </div>

                                </div>

                            </div>

                        </div>

                    </div>

                    {/* RECOMMENDATIONS */}
                    <div className="mt-8">

                        <h5 className="px-2 py-2 text-sm font-semibold text-[#302447]">
                            Recommended for you
                        </h5>

                        <div className="flex flex-col gap-3 px-2 py-2">

                            {recommendations.map((item) => (
                                <div
                                    key={item._id}
                                    onClick={() => navigate(`/events/${item._id}`)}
                                    className="flex gap-2 cursor-pointer group"
                                >

                                    {/* Recommendation image */}
                                    <div className="w-24 h-32 shrink-0 overflow-hidden">

                                        <img
                                            src={item.image}
                                            alt={item.title}
                                            className="w-full h-full object-cover rounded-xl transition-transform duration-500 ease-out group-hover:scale-110"
                                        />

                                    </div>

                                    {/* Recommendation information */}
                                    <div className="flex flex-col justify-between font-semibold text-[10px] pl-1 min-w-0 py-1">

                                        <h5 className="text-[12px] leading-4 text-[#302447]">
                                            {item.title}
                                        </h5>

                                        <p className="leading-4 text-[#9b9b9b] font-light">
                                            {item.venue}
                                        </p>

                                        <div className="leading-4 text-[#9b9b9b] font-light">

                                            <p>
                                                {new Date(item.eventDate).toLocaleDateString()}
                                            </p>

                                            <p>
                                                {item.location}
                                            </p>

                                        </div>

                                        <p className="text-[12px] text-[#424B56]">
                                            ৳
                                            {Math.min(
                                                ...(item.ticketTypes || [])
                                                    .filter((t) => t.quantity > 0)
                                                    .map((t) => t.price)
                                                    .concat([0])
                                            ).toLocaleString()}
                                            {" "}onwards
                                        </p>

                                    </div>

                                </div>
                            ))}

                            {recommendations.length === 0 && (
                                <p className="text-xs text-[#999999] px-2">
                                    No recommendations available.
                                </p>
                            )}

                        </div>

                    </div>

                </div>

            </div>

        </div>
    );
}

export default EventDetails;