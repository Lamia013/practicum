import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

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

interface SeatSelectionState {
    event: EventData;
    ticket: TicketType;
    quantity: number;
    ticketTotal: number;
}

function SeatSelection() {
    const API = import.meta.env.VITE_API_URL;
    const location = useLocation();
    const navigate = useNavigate();

    const state = location.state as SeatSelectionState | null;

    const [selectedSeats, setSelectedSeats] = useState<SelectedSeat[]>([]);
    const [zoomLevel, setZoomLevel] = useState(1);

    const [soldSeats, setSoldSeats] = useState<string[]>([]);
    const [seatsLoading, setSeatsLoading] = useState(true);
    const [seatsError, setSeatsError] = useState("");

    const rows = ["A", "B", "C", "D", "E", "F", "G"];
    const seatCount = 8;
    useEffect(() => {
        const fetchSoldSeats = async () => {
            try {
                setSeatsLoading(true);
                setSeatsError("");

                const response = await fetch(
                    `${API}/api/seats/${state.event._id}/seats`
                );

                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error(data.message || "Failed to fetch sold seats.");
                }

                setSoldSeats(data.soldSeats || []);

                console.log("Sold seats from database:", data.soldSeats);

            } catch (error) {
                console.error("Sold seats error:", error);
                setSeatsError("Unable to load seat availability. Please try again.");
            } finally {
                setSeatsLoading(false);
            }
        };

        if (state?.event?._id) {
            fetchSoldSeats();
        } else {
            setSeatsLoading(false);
        }

    }, [API, state?.event?._id]);
    // Protect the page if someone opens it directly.
    if (!state?.event || !state?.ticket) {
        return (
            <div className="text-center py-20">
                <p className="text-[#777777] mb-4">
                    Please select your tickets first.
                </p>

                <button
                    onClick={() => navigate("/events")}
                    className="bg-[#587795] text-white px-5 py-2 rounded-full"
                >
                    Browse Events
                </button>
            </div>
        );
    }

    const { event, ticket, quantity, ticketTotal } = state;

    const getSeatPrice = (row: string) => {
        return rows.indexOf(row) < 4 ? 400 : 300;
    };

    const seatSurcharge = selectedSeats.reduce(
        (sum, seat) => sum + seat.price,
        0
    );

    const total = ticketTotal + seatSurcharge;
    const toggleSeat = (id: string) => {
        if (seatsLoading || seatsError) return;

        if (soldSeats.includes(id)) return;

        const existing = selectedSeats.find(
            seat => seat.id === id
        );

        if (existing) {
            setSelectedSeats(current =>
                current.filter(seat => seat.id !== id)
            );
            return;
        }

        if (selectedSeats.length >= quantity) {
            alert(`You can only select ${quantity} seats.`);
            return;
        }

        setSelectedSeats(current => [
            ...current,
            {
                id,
                price: getSeatPrice(id.charAt(0))
            }
        ]);
    };

    const goToRow = (row: string) => {
        document.getElementById(`row-${row}`)?.scrollIntoView({
            behavior: "smooth",
            block: "center"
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

    const continueBooking = () => {
        if (selectedSeats.length !== quantity) {
            alert(`Please select exactly ${quantity} seats.`);
            return;
        }

        const booking = {
            event,
            ticket,
            ticketName: ticket.name,
            ticketPrice: ticket.price,
            quantity,
            ticketTotal,
            seats: selectedSeats,
            seatSurcharge,
            total
        };

        navigate("/payment", {
            state: booking
        });
    };

    return (
        <div className="w-11/12 mx-auto text-[#424B56] pb-32">

            {/* HEADER */}
            <div className="py-5 border-b border-[#E8E7E3]">

                <button
                    onClick={() => navigate(-1)}
                    className="text-sm text-[#777777] hover:text-[#587795]"
                >
                    <i className="fa-solid fa-arrow-left mr-1" />
                    Showtimes
                </button>

                <div className="flex items-center gap-4 mt-5">

                    <img
                        src={event.image}
                        alt={event.title}
                        className="w-14 h-20 object-cover rounded-md"
                    />

                    <div className="flex flex-col gap-1 min-w-0">

                        <h1 className="text-xl font-semibold text-[#302447]">
                            {event.title}
                        </h1>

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
            </div>

            {/* SELECTED TICKET SUMMARY */}
            <div className="bg-white border border-[#E8E7E3] rounded-lg p-4 my-6">

                <div className="flex justify-between items-center gap-3 flex-wrap">

                    <div>
                        <p className="text-[10px] text-[#999999] uppercase tracking-wider">
                            Your selected ticket
                        </p>

                        <h2 className="text-sm font-semibold text-[#302447]">
                            {ticket.name}
                        </h2>
                    </div>

                    <div className="text-right">
                        <p className="text-[10px] text-[#999999]">
                            Ticket price
                        </p>

                        <p className="text-sm font-semibold text-[#587795]">
                            ৳{ticket.price.toLocaleString("en-BD")}
                        </p>
                    </div>

                </div>

                <div className="flex justify-between mt-3 pt-3 border-t border-[#E8E7E3]">
                    <p className="text-xs text-[#777777]">Quantity</p>

                    <p className="text-xs font-semibold text-[#302447]">
                        {quantity} ticket(s)
                    </p>
                </div>

            </div>

            {/* SEAT CONTROLS */}
            <div className="flex justify-between items-center flex-wrap gap-3">

                <h2 className="text-sm font-semibold text-[#302447]">
                    Choose your seats
                </h2>

                <div className="flex items-center gap-2">

                    <span className="text-[10px] text-[#777777]">
                        Row
                    </span>

                    <select
                        defaultValue=""
                        onChange={e => goToRow(e.target.value)}
                        className="border border-[#E8E7E3] bg-white rounded-md px-2 py-2 text-xs outline-none"
                    >
                        <option value="">Go to</option>

                        {rows.map(row => (
                            <option key={row} value={row}>
                                {row}
                            </option>
                        ))}
                    </select>

                    <button
                        onClick={() => setZoomLevel(1)}
                        title="Reset zoom"
                        className="border border-[#E8E7E3] rounded-md w-9 h-9"
                    >
                        <i className="fa-solid fa-expand text-xs" />
                    </button>

                    <button
                        onClick={() => setZoomLevel(v => Math.min(1.25, v + 0.1))}
                        title="Zoom in"
                        className="border border-[#E8E7E3] rounded-md w-9 h-9"
                    >
                        <i className="fa-solid fa-magnifying-glass-plus text-xs" />
                    </button>

                    <button
                        onClick={() => setZoomLevel(v => Math.max(0.8, v - 0.1))}
                        title="Zoom out"
                        className="border border-[#E8E7E3] rounded-md w-9 h-9"
                    >
                        <i className="fa-solid fa-magnifying-glass-minus text-xs" />
                    </button>

                </div>
            </div>

            {/* LEGEND */}
            <div className="flex flex-wrap items-center gap-4 py-4 mt-3 border-b border-[#E8E7E3] text-[10px]">

                <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 border border-[#D8D8D3] bg-[#F5F5F2]" />
                    Available
                </div>

                <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 bg-[#587795]" />
                    Selected
                </div>

                <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 bg-[#D6D6D2]" />
                    Sold
                </div>

                <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 border border-[#B18D58]" />
                    Premium +৳400
                </div>

                <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 border border-[#587795]" />
                    Regular +৳300
                </div>

            </div>
            {seatsLoading && (
                <p className="text-center text-sm text-[#777777] py-8">
                    <i className="fa-solid fa-spinner fa-spin mr-2" />
                    Loading available seats...
                </p>
            )}

            {seatsError && (
                <div className="text-center py-8">
                    <p className="text-sm text-red-500 mb-3">
                        {seatsError}
                    </p>

                    <button
                        onClick={() => window.location.reload()}
                        className="text-sm text-[#587795] underline"
                    >
                        Try again
                    </button>
                </div>
            )}
            {/* SEAT MAP */}
            <div className={`overflow-x-auto py-8 ${seatsLoading || seatsError ? "hidden" : ""
                }`}>

                <div
                    className="min-w-[370px] flex flex-col items-center gap-8 origin-top transition-transform duration-300"
                    style={{
                        transform: `scale(${zoomLevel})`
                    }}
                >

                    {/* PREMIUM */}
                    <div className="w-full">

                        <div className="border-l-[3px] border-[#B18D58] pl-2 mb-4">
                            <p className="text-xs font-medium text-[#302447]">
                                Premium Seat
                                <span className="text-[#B18D58] ml-1">
                                    +৳400
                                </span>
                            </p>
                        </div>

                        <div className="flex flex-col gap-3">

                            {rows.slice(0, 4).map(row => (
                                <div
                                    id={`row-${row}`}
                                    key={row}
                                    className="flex items-center justify-center gap-2"
                                >

                                    <span className="w-[22px] text-center text-[11px]">
                                        {row}
                                    </span>

                                    {Array.from(
                                        { length: seatCount },
                                        (_, i) => {
                                            const id = `${row}${i + 1}`;

                                            const sold = soldSeats.includes(id);

                                            const selected = selectedSeats.some(
                                                seat => seat.id === id
                                            );

                                            return (
                                                <button
                                                    key={id}
                                                    type="button"
                                                    disabled={sold || seatsLoading || !!seatsError}
                                                    onClick={() => toggleSeat(id)}
                                                    title={sold ? "Already sold" : `${id} - Premium`}
                                                    className={`w-[43px] h-[34px] shrink-0 rounded-[5px] border text-[11px] transition-all ${sold
                                                        ? "bg-[#D6D6D2] border-[#D6D6D2] text-[#999999] cursor-not-allowed"
                                                        : selected
                                                            ? "bg-[#587795] border-[#587795] text-white"
                                                            : "bg-[#F5F5F2] border-[#B18D58] hover:bg-[#F1EBDD]"
                                                        }`}
                                                >
                                                    {i + 1}
                                                </button>
                                            );
                                        }
                                    )}

                                </div>
                            ))}

                        </div>
                    </div>

                    {/* REGULAR */}
                    <div className="w-full">

                        <div className="border-l-[3px] border-[#587795] pl-2 mb-4">
                            <p className="text-xs font-medium text-[#302447]">
                                Regular Seat
                                <span className="text-[#587795] ml-1">
                                    +৳300
                                </span>
                            </p>
                        </div>

                        <div className="flex flex-col gap-3">

                            {rows.slice(4).map(row => (
                                <div
                                    id={`row-${row}`}
                                    key={row}
                                    className="flex items-center justify-center gap-2"
                                >

                                    <span className="w-[22px] text-center text-[11px]">
                                        {row}
                                    </span>

                                    {Array.from(
                                        { length: seatCount },
                                        (_, i) => {
                                            const id = `${row}${i + 1}`;

                                            const sold = soldSeats.includes(id);

                                            const selected = selectedSeats.some(
                                                seat => seat.id === id
                                            );

                                            return (
                                                <button
                                                    key={id}
                                                    type="button"
                                                    disabled={sold || seatsLoading || !!seatsError}
                                                    onClick={() => toggleSeat(id)}
                                                    title={sold ? "Already sold" : `${id} - Regular`}
                                                    className={`w-[43px] h-[34px] shrink-0 rounded-[5px] border text-[11px] transition-all ${sold
                                                        ? "bg-[#D6D6D2] border-[#D6D6D2] text-[#999999] cursor-not-allowed"
                                                        : selected
                                                            ? "bg-[#587795] border-[#587795] text-white"
                                                            : "bg-[#F5F5F2] border-[#D8D8D3] hover:bg-[#EAF0F5]"
                                                        }`}
                                                >
                                                    {i + 1}
                                                </button>
                                            );
                                        }
                                    )}

                                </div>
                            ))}

                        </div>
                    </div>

                </div>
            </div>

            {/* REQUIRED SEATS */}
            <p className="text-center text-[10px] text-[#999999] mt-5">
                Select exactly {quantity} seat(s) to continue.
                <span className="ml-1 text-[#587795]">
                    ({selectedSeats.length}/{quantity} selected)
                </span>
            </p>

            {/* FIXED BOTTOM BAR */}
            <div className="fixed bottom-0 left-0 w-full bg-white border-t border-[#E8E7E3] shadow-lg z-50">

                <div className="w-11/12 mx-auto py-3 flex justify-between items-center gap-4">

                    <div className="flex flex-col gap-1 min-w-0">

                        <div className="flex flex-wrap items-center gap-2">

                            <span className="bg-[#587795] text-white text-[9px] px-2 py-1 rounded">
                                {ticket.name}
                            </span>

                            <p className="text-[10px] text-[#777777]">
                                {selectedSeats.length
                                    ? selectedSeats.map(seat => seat.id).join(", ")
                                    : "No seats selected"}
                            </p>

                        </div>

                        <div className="flex items-center gap-2">
                            <p className="text-[10px] text-[#777777]">
                                TOTAL
                            </p>

                            <p className="text-base font-bold text-[#302447]">
                                ৳{total.toLocaleString("en-BD")}
                            </p>
                        </div>

                    </div>

                    <button
                        onClick={continueBooking}
                        disabled={
                            seatsLoading ||
                            !!seatsError ||
                            selectedSeats.length !== quantity
                        }
                        className="bg-[#587795] hover:bg-[#45647F] text-white px-6 py-3 rounded-full text-xs font-semibold transition-all shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Continue
                        <i className="fa-solid fa-arrow-right ml-1" />
                    </button>

                </div>
            </div>

        </div>
    );
}

export default SeatSelection;