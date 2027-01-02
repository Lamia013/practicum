import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

interface Event {
    _id: string;
    title: string;
    image: string;
    venue: string;
    eventDate: string;
    location: string;
    price: number;
}

interface EventCardProps {
    event: Event;
}

interface FavoritesResponse {
    success: boolean;
    favorites: Array<string | { _id: string }>;
    message?: string;
}

interface ToggleFavoriteResponse {
    success: boolean;
    isFavorite: boolean;
    message?: string;
}

const API_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

function EventCard({ event }: EventCardProps) {
    const [isFavorite, setIsFavorite] = useState(false);
    const [loading, setLoading] = useState(false);

    // Check whether the event is already in favourites
    useEffect(() => {
        let cancelled = false;

        const fetchFavorites = async () => {
            const token = localStorage.getItem("token");

            if (!token) {
                setIsFavorite(false);
                return;
            }

            try {
                const response = await fetch(
                    `${API_URL}/api/profile/favorites`,
                    {
                        method: "GET",
                        headers: {
                            Authorization: `Bearer ${token}`
                        },
                        cache: "no-store"
                    }
                );

                const data: FavoritesResponse = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Could not load favourites."
                    );
                }

                const exists = data.favorites.some((favorite) => {
                    const favoriteId =
                        typeof favorite === "string"
                            ? favorite
                            : favorite._id;

                    return favoriteId === event._id;
                });

                if (!cancelled) {
                    setIsFavorite(exists);
                }
            } catch (error) {
                console.error("Fetch favorites error:", error);
            }
        };

        fetchFavorites();

        return () => {
            cancelled = true;
        };
    }, [event._id]);

    // Add or remove event from favourites
    const handleFavorite = async (
        e: React.MouseEvent<HTMLButtonElement>
    ) => {
        e.preventDefault();
        e.stopPropagation();

        const token = localStorage.getItem("token");

        if (!token) {
            alert("Please log in to add events to your favourites.");
            return;
        }

        if (loading) return;

        setLoading(true);

        try {
            const response = await fetch(
                `${API_URL}/api/profile/favorites/${event._id}`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    },
                    cache: "no-store"
                }
            );

            const data: ToggleFavoriteResponse = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Could not update favourite."
                );
            }

            setIsFavorite(data.isFavorite);

        } catch (error) {
            console.error("Favorite error:", error);

            alert(
                error instanceof Error
                    ? error.message
                    : "Something went wrong."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex w-full min-w-0 relative">

            <Link
                to={`/event/${event._id}`}
                reloadDocument
                className="flex w-full min-w-0"
            >

                <div className="w-1/2 h-[26vh] shrink-0 overflow-hidden relative rounded-xl">

                    <img
                        src={event.image}
                        alt={event.title}
                        className="w-full h-full object-cover transition-transform duration-500 ease-out hover:scale-110"
                    />
                    {/* Favourite Button */}
                    <button
                        type="button"
                        onClick={handleFavorite}
                        disabled={loading}
                        aria-label={
                            isFavorite
                                ? "Remove from favourites"
                                : "Add to favourites"
                        }
                        aria-pressed={isFavorite}
                        className="absolute top-2 right-2 z-20 flex items-center justify-center
                w-9 h-9 rounded-full bg-black/45 text-white
                hover:scale-125 transition duration-300
                disabled:opacity-50"
                    >
                        <i
                            className={`fa-heart text-base drop-shadow-md transition duration-300 ${isFavorite
                                    ? "fa-solid text-white"
                                    : "fa-regular text-white"
                                }`}
                        ></i>
                    </button>
                </div>

                <div className="flex flex-col justify-between font-semibold text-[10px] pl-2 min-h-[26vh] py-1 flex-1 min-w-0">

                    <h5 className="text-[12px] leading-4">
                        {event.title}
                    </h5>

                    <p className="leading-4 text-[#9b9b9b] font-light">
                        {event.venue}
                    </p>

                    <div className="leading-4 text-[#9b9b9b] font-light">
                        <p>
                            {new Date(event.eventDate).toLocaleDateString("en-GB")}
                        </p>

                        <p>{event.location}</p>
                    </div>

                    <p className="text-[12px]">
                        ৳{event.price} onwards
                    </p>

                </div>

            </Link>

        </div>
    );
}

export default EventCard;