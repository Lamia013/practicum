
interface HistoryProps {
    bookings: {
        _id: string;
        event?: {
            title?: string;
        };
        ticketType: string;
        quantity: number;
        seats?: {
            id: string;
        }[];
        total: number;
        status: string;
    }[];
    formatPrice: (price: number) => string;
}

function History({ bookings, formatPrice }: HistoryProps) {
    return (
        <div>
            <h2 className="text-lg font-semibold text-[#302447]">
                My Bookings
            </h2>

            <p className="text-xs text-[#999999] mt-1 mb-5">
                View your purchased tickets and booking details.
            </p>

            {bookings.length === 0 ? (
                <div className="border border-[#E8E7E3] rounded-lg p-10 text-center">
                    <i className="fa-solid fa-ticket text-3xl text-[#D5D5D0]" />

                    <h3 className="font-semibold text-[#302447] mt-4">
                        No bookings yet
                    </h3>

                    <p className="text-xs text-[#999999] mt-2">
                        Your purchased tickets will appear here.
                    </p>
                </div>
            ) : (
                <div className="flex flex-col gap-4">
                    {bookings.map(booking => (
                        <div
                            key={booking._id}
                            className="border border-[#E8E7E3] rounded-lg p-4"
                        >
                            <h3 className="font-semibold text-sm text-[#302447]">
                                {booking.event?.title || "Event"}
                            </h3>

                            <p className="text-xs text-[#999999] mt-2">
                                Booking ID: {booking._id}
                            </p>

                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
                                <div>
                                    <p className="text-[10px] text-[#999999]">
                                        Ticket Type
                                    </p>
                                    <p className="text-xs mt-1">
                                        {booking.ticketType}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-[10px] text-[#999999]">
                                        Quantity
                                    </p>
                                    <p className="text-xs mt-1">
                                        {booking.quantity}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-[10px] text-[#999999]">
                                        Seats
                                    </p>
                                    <p className="text-xs mt-1">
                                        {booking.seats?.map(s => s.id).join(", ") || "N/A"}
                                    </p>
                                </div>
                            </div>

                            <div className="border-t border-[#E8E7E3] mt-4 pt-3 flex justify-between">
                                <div>
                                    <p className="text-[10px] text-[#999999]">
                                        Total Paid
                                    </p>

                                    <p className="text-sm font-bold text-[#587795] mt-1">
                                        {formatPrice(booking.total)}
                                    </p>
                                </div>

                                <span className="text-xs text-green-700">
                                    {booking.status}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default History;
