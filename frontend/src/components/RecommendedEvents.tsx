import { useEffect, useState } from "react";
import EventCard from "./eventCard";
import { apiRequest } from "../services/api";

interface Event {
    _id: string;
    title: string;
    venue: string;
    location: string;
    category: string;
    image: string;
    eventDate: string;
    ticketTypes: {
        name: string;
        price: number;
        quantity: number;
    }[];
    price: number;
}

interface RecommendationResponse {
    success: boolean;
    source: "ai" | "fallback";
    recommendations: Event[];
    message?: string;
}

function RecommendedEvents() {
    const [events, setEvents] = useState<Event[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;

        const fetchRecommendations = async () => {
            // Recommendations are only available to logged-in users.
            if (!localStorage.getItem("token")) {
                setLoading(false);
                return;
            }

            try {
                const data: RecommendationResponse =
                    await apiRequest("/api/recommendations");

                if (cancelled) return;

                const formattedEvents = data.recommendations.map(
                    (event) => ({
                        ...event,
                        price: event.ticketTypes?.length
                            ? Math.min(
                                ...event.ticketTypes.map(
                                    (ticket) => ticket.price
                                )
                            )
                            : 0
                    })
                );

                setEvents(formattedEvents);

            } catch (error) {
                console.error(
                    "Failed to load recommendations:",
                    error
                );
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchRecommendations();

        return () => {
            cancelled = true;
        };
    }, []);

    // Don't display an empty recommendation section.
    if (!localStorage.getItem("token")) {
        return null;
    }

    if (!loading && events.length === 0) {
        return null;
    }

    return (
        <section className="w-11/12 mx-auto mt-12 mb-10">

            <div className="flex items-center justify-between mb-6">

                <div>
                    <h2 className="text-2xl font-bold text-[#424B56]">
                        Recommended For You
                    </h2>

                    <p className="text-sm text-gray-500 mt-1">
                        Events selected based on your interests and activity.
                    </p>
                </div>

                <i className="fa-solid fa-wand-magic-sparkles text-2xl text-[#B18D58]"></i>

            </div>

            {loading ? (
                <p className="text-gray-500">
                    Finding events for you...
                </p>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">

                    {events.map((event) => (
                        <EventCard
                            key={event._id}
                            event={event}
                        />
                    ))}

                </div>
            )}

        </section>
    );
}

export default RecommendedEvents;