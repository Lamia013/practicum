
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

interface Event {
    _id: string;
    title: string;
    image: string;
    price: number;
}

interface FeaturedEventCardProps {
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

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

function FeaturedEventCard({ event }: FeaturedEventCardProps) {
    const [isFavorite, setIsFavorite] = useState(false);
    const [loading, setLoading] = useState(false);

    // Check whether this event is already in favourites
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

    // Add or remove this event from favourites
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
        <div className="relative w-full h-full min-h-[26vh] overflow-hidden rounded-xl">

            <Link
                to={`/event/${event._id}`}
                className="absolute inset-0 block w-full h-full overflow-hidden rounded-xl"
            >
                {/* Full-cover event image */}
                <img
                    src={event.image}
                    alt={event.title}
                    className="absolute inset-0 w-full h-full object-cover object-center"
                />

                {/* Event information */}
                <div className="absolute bottom-0 left-0 w-full bg-black/60 text-white p-4 rounded-b-xl">
                    <h3 className="text-base font-medium leading-5">
                        {event.title}
                    </h3>

                    <p className="text-sm mt-3">
                        <span className="font-semibold text-lg">
                            ৳{event.price}
                        </span>{" "}
                        onwards
                    </p>
                </div>
            </Link>

            {/* Favourite button */}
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
                    className={`fa-heart text-base drop-shadow-md transition duration-300 ${
                        isFavorite
                            ? "fa-solid text-white"
                            : "fa-regular text-white"
                    }`}
                ></i>
            </button>

        </div>
    );
}

export default FeaturedEventCard;