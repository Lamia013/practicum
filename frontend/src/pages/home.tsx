
import { useState, useEffect } from "react";
import EventCategory from "../components/eventCategory";
import EventCard from "../components/eventCard";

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

function Home() {
    const [events, setEvents] = useState<Event[]>([]);
    const [categories, setCategories] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [selectedCategory, setSelectedCategory] = useState("");
    const [categoryEvents, setCategoryEvents] = useState<Event[]>([]);
    const [categoryLoading, setCategoryLoading] = useState(false);

    // Image slider states
    const [sliderImages, setSliderImages] = useState<string[]>([]);
    const [currentSlide, setCurrentSlide] = useState(0);

    // Fetch events from MongoDB
    useEffect(() => {
        const fetchEvents = async () => {
            try {
                const response = await fetch(
                    `${import.meta.env.VITE_API_URL}/api/events/home`
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Failed to load events.");
                }

                const formattedEvents: Event[] = data.events.map(
                    (event: Event) => ({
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
                setCategories(data.categories);

                // Retrieve unique image URLs from database events
                const images = formattedEvents
                    .map((event) => event.image)
                    .filter(
                        (image): image is string =>
                            typeof image === "string" &&
                            image.trim() !== ""
                    );

                // Use up to 5 unique images
                setSliderImages([...new Set(images)].slice(0, 5));

            } catch (error) {
                console.error(error);
                setError("Unable to load events.");
            } finally {
                setLoading(false);
            }
        };

        fetchEvents();
    }, []);

    // Automatic image slider
    useEffect(() => {
        if (sliderImages.length <= 1) return;

        const timer = setInterval(() => {
            setCurrentSlide((prev) =>
                (prev + 1) % sliderImages.length
            );
        }, 4000);

        return () => clearInterval(timer);
    }, [sliderImages]);

    // Favorites
    const [favorites, setFavorites] = useState<string[]>([]);

    const toggleFavorite = (eventId: string) => {
        setFavorites((prev) =>
            prev.includes(eventId)
                ? prev.filter((id) => id !== eventId)
                : [...prev, eventId]
        );
    };

    const favoriteButton = (eventId: string, featured = false) => (
        <button
            type="button"
            onClick={() => toggleFavorite(eventId)}
            className={`favorite-btn absolute ${
                featured ? "top-3 right-3" : "top-2 right-2"
            } z-10 text-white/80 hover:text-red-300 transition duration-300`}
        >
            <i
                className={`fa-heart ${
                    favorites.includes(eventId)
                        ? "fa-solid text-red-400"
                        : "fa-regular"
                } ${featured ? "text-lg" : ""} drop-shadow-md`}
            ></i>
        </button>
    );

    // Category selection
    const handleCategoryClick = async (category: string) => {
        setSelectedCategory(category);
        setCategoryLoading(true);
        setCategoryEvents([]);
        setError("");

        try {
            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/api/events/category/${encodeURIComponent(category)}`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to load events."
                );
            }

            const formattedEvents: Event[] = data.events.map(
                (event: Event) => ({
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

            setCategoryEvents(formattedEvents);

        } catch (error) {
            console.error(error);
            setError("Unable to load category events.");
        } finally {
            setCategoryLoading(false);
        }
    };

    // Back to home
    const handleBackToHome = () => {
        setSelectedCategory("");
        setCategoryEvents([]);
        setCategoryLoading(false);
        setError("");
    };

    return (
        <div id="home" className="tab-content">

            {/* Image slider */}
            {sliderImages.length > 0 && (
                <div className="w-11/12 mx-auto overflow-hidden">

                    <div className="relative w-full h-[50vh] flex items-center justify-center -mt-7">

                        {/* Images */}
                        <div className="relative w-11/12 h-full flex items-center justify-center">

                            {sliderImages.map((image, index) => {

                                const position =
                                    (index - currentSlide + sliderImages.length) %
                                    sliderImages.length;

                                let transform = "translateX(0) scale(0.65)";
                                let width = "25%";
                                let opacity = 0;
                                let zIndex = 10;

                                if (position === 0) {
                                    transform = "translateX(0) scale(1)";
                                    width = "95%";
                                    opacity = 1;
                                    zIndex = 30;
                                } else if (position === 1) {
                                    transform = "translateX(145%) scale(0.85)";
                                    width = "30%";
                                    opacity = 0.8;
                                    zIndex = 20;
                                } else if (
                                    position === sliderImages.length - 1
                                ) {
                                    transform = "translateX(-145%) scale(0.85)";
                                    width = "30%";
                                    opacity = 0.8;
                                    zIndex = 20;
                                }

                                return (
                                    <img
                                        key={image}
                                        src={image}
                                        alt={`Slide ${index + 1}`}
                                        className="absolute object-cover rounded-2xl shadow-xl transition-all duration-[600ms] ease-in-out"
                                        style={{
                                            width,
                                            height: "65%",
                                            transform,
                                            opacity,
                                            zIndex,
                                            filter:
                                                position === 0
                                                    ? "brightness(1)"
                                                    : "brightness(0.75)"
                                        }}
                                    />
                                );
                            })}

                        </div>

                        {/* Previous */}
                        {sliderImages.length > 1 && (
                            <button
                                type="button"
                                onClick={() =>
                                    setCurrentSlide(
                                        (prev) =>
                                            (prev - 1 + sliderImages.length) %
                                            sliderImages.length
                                    )
                                }
                                className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-40 bg-white/70 hover:bg-white text-gray-800 w-10 h-10 rounded-full shadow-md transition"
                            >
                                <i className="fa-solid fa-chevron-left"></i>
                            </button>
                        )}

                        {/* Next */}
                        {sliderImages.length > 1 && (
                            <button
                                type="button"
                                onClick={() =>
                                    setCurrentSlide(
                                        (prev) =>
                                            (prev + 1) % sliderImages.length
                                    )
                                }
                                className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-40 bg-white/70 hover:bg-white text-gray-800 w-10 h-10 rounded-full shadow-md transition"
                            >
                                <i className="fa-solid fa-chevron-right"></i>
                            </button>
                        )}

                    </div>

                    {/* Dots */}
                    {sliderImages.length > 1 && (
                        <div className="flex justify-center gap-3 -mt-7 relative z-50">

                            {sliderImages.map((_, index) => (
                                <button
                                    key={index}
                                    type="button"
                                    onClick={() => setCurrentSlide(index)}
                                    className={`h-1 rounded-full transition-all duration-300 ${
                                        currentSlide === index
                                            ? "w-6 bg-[#587795]"
                                            : "w-6 bg-gray-300"
                                    }`}
                                />
                            ))}

                        </div>
                    )}

                </div>
            )}

            {/* Category navbar */}
            <div
                id="categories"
                className="bg-[#fffdfd] border border-gray-200 rounded-lg flex mx-auto w-11/12 mt-8 justify-between font-semibold text-sm overflow-x-auto"
            >
                {[
                    { name: "Exhibition", icon: "fa-image" },
                    { name: "Technology", icon: "fa-microchip" },
                    { name: "Academic", icon: "fa-book-open" },
                    { name: "Cultural", icon: "fa-ranking-star" },
                    { name: "Children", icon: "fa-baby" },
                    { name: "Anime", icon: "fa-wand-magic-sparkles" },
                    { name: "Concert", icon: "fa-music" },
                    { name: "Drama", icon: "fa-masks-theater" },
                    { name: "Sports", icon: "fa-basketball" },
                    { name: "Other", icon: "fa-grip" }
                ].map((item) => (

                    <button
                        key={item.name}
                        type="button"
                        onClick={() => handleCategoryClick(item.name)}
                        className="group flex flex-col items-center py-6 px-6 gap-2 shrink-0 cursor-pointer hover:text-[#B18D58] transition duration-300"
                    >
                        <i className={`fa-solid ${item.icon} text-xl`}></i>
                        <p>{item.name}</p>
                    </button>

                ))}

            </div>

            {/* Selected category events */}
            {selectedCategory && (
                <div className="mx-auto w-11/12 mt-8">

                    <div className="flex justify-between items-center mb-6">

                        <h2 className="text-2xl font-bold text-[#4D4D4D]">
                            {selectedCategory} Events
                        </h2>

                        <button
                            type="button"
                            onClick={handleBackToHome}
                            className="text-sm font-semibold text-[#587795] hover:text-[#B18D58] transition cursor-pointer"
                        >
                            <i className="fa-solid fa-arrow-left mr-2"></i>
                            Go Back
                        </button>

                    </div>

                    {categoryLoading ? (
                        <p>Loading events...</p>
                    ) : error ? (
                        <p className="text-red-500">{error}</p>
                    ) : categoryEvents.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                            {categoryEvents.map((event) => (
                                <EventCard
                                    key={event._id}
                                    event={event}
                                />
                            ))}
                        </div>
                    ) : (
                        <p>No events found in this category.</p>
                    )}

                </div>
            )}

            {/* Dynamic Event Categories */}
            {!selectedCategory && (
                <div>

                    {loading && (
                        <p className="text-center text-gray-500 mt-8">
                            Loading events...
                        </p>
                    )}

                    {error && (
                        <p className="text-center text-red-500 mt-8">
                            {error}
                        </p>
                    )}

                    {!loading && !error && categories.map((category) => {

                        const categoryEvents = events.filter(
                            (event) => event.category === category
                        );

                        return (
                            <EventCategory
                                key={category}
                                category={category}
                                events={categoryEvents}
                                onViewAll={handleCategoryClick}
                            />
                        );
                    })}

                </div>
            )}

        </div>
    );
}

export default Home;