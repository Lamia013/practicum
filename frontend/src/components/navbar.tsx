import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";

interface Event {
    _id: string;
    title: string;
    venue: string;
    location: string;
    image: string;
    eventDate: string;
}

function Navbar() {
    const navigate = useNavigate();

    const [search, setSearch] = useState("");
    const [results, setResults] = useState<Event[]>([]);
    const [searchLoading, setSearchLoading] = useState(false);
    const [showResults, setShowResults] = useState(false);

    const getProfileDestination = () => {
        if (localStorage.getItem("adminToken")) {
            return "/admin";
        }

        if (localStorage.getItem("orgToken")) {
            return "/organization";
        }

        if (localStorage.getItem("token")) {
            return "/profile";
        }

        return "/authentication";
    };

    const [profileDestination, setProfileDestination] = useState(
        getProfileDestination()
    );

    const isLoggedIn = profileDestination !== "/authentication";

    useEffect(() => {
        const checkLogin = () => {
            setProfileDestination(getProfileDestination());
        };

        window.addEventListener("authChanged", checkLogin);

        return () => {
            window.removeEventListener("authChanged", checkLogin);
        };
    }, []);

    // Backend search with debounce
    useEffect(() => {
        if (!search.trim()) {
            setResults([]);
            setShowResults(false);
            setSearchLoading(false);
            return;
        }

        const timer = setTimeout(async () => {
            try {
                setSearchLoading(true);

                const response = await fetch(
                    `${import.meta.env.VITE_API_URL}/api/events/search?q=${encodeURIComponent(search.trim())}`
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message);
                }

                setResults(data.events || []);
                setShowResults(true);

            } catch (error) {
                console.error("Search failed:", error);
                setResults([]);

            } finally {
                setSearchLoading(false);
            }
        }, 400);

        return () => clearTimeout(timer);

    }, [search]);

    const handleSearch = () => {
        if (!search.trim()) return;

        setShowResults(false);

        navigate(`/events?search=${encodeURIComponent(search.trim())}`);
    };

    const navClass = ({ isActive }: { isActive: boolean }) =>
        `relative pb-2 cursor-pointer transition-colors duration-300
        after:content-[''] after:absolute after:bottom-0 after:left-0
        after:h-[2px] after:bg-[#B18D58]
        after:transition-all after:duration-500
        ${isActive
            ? "text-[#302447] after:w-full"
            : "text-[#424B56] after:w-0 hover:text-[#587795] hover:after:w-full"
        }`;

    return (
        <div className="bg-[#FDFDFC] text-[#424B56]">
            <div className="w-11/12 mx-auto py-6 border-b border-[#E8E7E3]">

                <div className="flex flex-wrap items-center justify-between gap-5">

                    {/* LOGO */}
                    <Link to="/" className="text-3xl font-bold">
                        <span className="text-[#587795]">Shi</span>
                        <span className="text-[#B18D58]">Guang</span>
                    </Link>

                    {/* NAVIGATION */}
                    <div className="flex flex-wrap items-center gap-7 text-sm font-medium">

                        <NavLink to="/" end className={navClass}>
                            Home
                        </NavLink>

                        <Link
                            to="/#categories"
                            onClick={(e) => {
                                e.preventDefault();

                                if (window.location.pathname === "/") {
                                    document.getElementById("categories")?.scrollIntoView({
                                        behavior: "smooth",
                                        block: "start"
                                    });
                                } else {
                                    navigate("/#categories");
                                }
                            }}
                            className="relative pb-2 cursor-pointer text-[#424B56] hover:text-[#587795] transition-colors duration-300
    after:content-[''] after:absolute after:bottom-0 after:left-0
    after:h-[2px] after:bg-[#B18D58] after:w-0
    after:transition-all after:duration-500 hover:after:w-full"
                        >
                            Events
                        </Link>

                        <NavLink to="/venue" className={navClass}>
                            Venue
                        </NavLink>

                        <NavLink to="/contact" className={navClass}>
                            Contact Us
                        </NavLink>

                        <NavLink to="/about" className={navClass}>
                            About Us
                        </NavLink>

                    </div>

                    {/* SEARCH */}
                    <div className="relative">

                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                handleSearch();
                            }}
                            className="flex items-center bg-[#F5F5F2] border border-[#E8E7E3] rounded-full px-4 py-2"
                        >
                            <button type="submit">
                                <i className="fa-solid fa-magnifying-glass text-[#81788e]"></i>
                            </button>

                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onFocus={() => {
                                    if (search.trim()) setShowResults(true);
                                }}
                                onKeyDown={(e) => {
                                    if (e.key === "Escape") {
                                        setShowResults(false);
                                    }
                                }}
                                placeholder="Search events..."
                                className="bg-transparent outline-none ml-2 w-32 sm:w-40 text-sm"
                            />
                        </form>

                        {/* SEARCH RESULTS DROPDOWN */}
                        {showResults && search.trim() && (
                            <div className="absolute top-full mt-2 right-0 w-72 sm:w-80 bg-white border border-[#E8E7E3] rounded-xl shadow-lg z-50 overflow-hidden">

                                {searchLoading && (
                                    <p className="p-4 text-sm text-[#81788e]">
                                        Searching events...
                                    </p>
                                )}

                                {!searchLoading && results.length === 0 && (
                                    <p className="p-4 text-sm text-[#81788e]">
                                        No events found.
                                    </p>
                                )}

                                {!searchLoading && results.map((event) => (
                                    <button
                                        key={event._id}
                                        type="button"
                                        onClick={() => {
                                            setShowResults(false);
                                            setSearch("");
                                            navigate(`/event/${event._id}`);
                                        }}
                                        className="w-full flex items-center gap-3 p-3 text-left hover:bg-[#F5F5F2] transition"
                                    >
                                        <img
                                            src={event.image}
                                            alt={event.title}
                                            className="w-12 h-12 rounded-lg object-cover"
                                        />

                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold text-[#302b43] truncate">
                                                {event.title}
                                            </p>

                                            <p className="text-xs text-[#81788e] truncate">
                                                {event.venue}, {event.location}
                                            </p>
                                        </div>
                                    </button>
                                ))}

                                {!searchLoading && results.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={handleSearch}
                                        className="w-full text-center text-sm text-[#587795] hover:bg-[#F5F5F2] p-3 border-t border-[#E8E7E3]"
                                    >
                                        View all search results
                                    </button>
                                )}

                            </div>
                        )}

                    </div>

                    {/* USER LINKS */}
                    <div className="flex items-center gap-5 text-sm">

                        <Link
                            to={profileDestination}
                            className="hover:text-[#587795]"
                        >
                            <i className="fa-regular fa-user mr-1"></i>
                            Profile
                        </Link>

                        {profileDestination === "/profile" && (
                            <>
                                <Link
                                    to="/profile?tab=favorites"
                                    className="hover:text-[#587795]"
                                >
                                    <i className="fa-regular fa-heart mr-1"></i>
                                    Favorites
                                </Link>

                                <Link
                                    to="/profile?tab=bookings"
                                    className="hover:text-[#587795]"
                                >
                                    <i className="fa-solid fa-ticket mr-1"></i>
                                    Tickets
                                </Link>
                            </>
                        )}

                    </div>

                </div>
            </div>
        </div>
    );
}

export default Navbar;


// ================= VENUE =================
export function Venue() {
    return (
        <div id="venue" className="min-h-screen w-11/12 mx-auto mt-8 pb-12">

            <h2 className="text-2xl font-semibold text-[#302b43] mb-3">
                Our Venues
            </h2>

            <p className="text-[#81788e] mb-6">
                Discover the perfect place for your next experience. ShiGuang brings
                you events across some of the finest venues in the city.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                <div className="border border-[#E8E7E3] rounded-xl overflow-hidden">
                    <img
                        src="https://images.unsplash.com/photo-1506157786151-b8491531f063"
                        className="w-full h-48 object-cover"
                        alt="Concert venue"
                    />

                    <div className="p-4">
                        <h3 className="text-lg font-semibold text-[#302b43]">
                            Grand Convention Hall
                        </h3>
                        <p className="text-sm text-[#81788e] mt-1">Uttara, Dhaka</p>
                        <p className="text-sm text-[#81788e] mt-3">
                            A spacious indoor venue perfect for concerts, exhibitions,
                            and large-scale celebrations.
                        </p>
                        <p className="text-sm text-[#587795] mt-3">
                            Capacity: 2,500 guests
                        </p>
                    </div>
                </div>

                <div className="border border-[#E8E7E3] rounded-xl overflow-hidden">
                    <img
                        src="https://images.unsplash.com/photo-1516280440614-37939bbacd81"
                        className="w-full h-48 object-cover"
                        alt="Event auditorium"
                    />

                    <div className="p-4">
                        <h3 className="text-lg font-semibold text-[#302b43]">
                            The Royal Auditorium
                        </h3>
                        <p className="text-sm text-[#81788e] mt-1">Gulshan, Dhaka</p>
                        <p className="text-sm text-[#81788e] mt-3">
                            An elegant space designed for live performances,
                            cultural programs, and special events.
                        </p>
                        <p className="text-sm text-[#587795] mt-3">
                            Capacity: 1,200 guests
                        </p>
                    </div>
                </div>

            </div>

            {/* JOIN US SECTION */}
            <div className="mt-12 bg-[#F5F5F2] border border-[#E8E7E3] rounded-2xl p-8 text-center">
                <h3 className="text-2xl font-semibold text-[#302b43]">
                    Want to Host Events with ShiGuang?
                </h3>

                <p className="text-[#81788e] mt-3 max-w-2xl mx-auto">
                    Join our event organizer community. Register your organization
                    and start creating events for your audience.
                </p>

                <Link
                    to="/authentication?type=organization&mode=register"
                    className="inline-block mt-6 px-8 py-3 rounded-full bg-[#302447] text-white font-medium hover:bg-[#587795] transition duration-300"
                >
                    Join Us
                </Link>
            </div>

        </div>
    );
}


// ================= CONTACT =================

export function Contact() {
    return (
        <div id="contact" className="min-h-screen w-11/12 mx-auto mt-8">

            <h2 className="text-2xl font-semibold text-[#302b43] mb-3">
                Get in Touch
            </h2>

            <p className="text-[#81788e] mb-6">
                Have questions about an event or need help with your booking?
                Our support team is happy to help.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

                <div className="space-y-5">

                    <div>
                        <h3 className="font-semibold text-[#302b43]">Email Address</h3>
                        <p className="text-sm text-[#81788e] mt-1">
                            support@shiguang.com
                        </p>
                    </div>

                    <div>
                        <h3 className="font-semibold text-[#302b43]">Phone Number</h3>
                        <p className="text-sm text-[#81788e] mt-1">
                            +880 1700-123456
                        </p>
                    </div>

                    <div>
                        <h3 className="font-semibold text-[#302b43]">Office Address</h3>
                        <p className="text-sm text-[#81788e] mt-1">
                            House 12, Road 5, Sector 4, Uttara, Dhaka, Bangladesh
                        </p>
                    </div>

                    <div>
                        <h3 className="font-semibold text-[#302b43]">Office Hours</h3>
                        <p className="text-sm text-[#81788e] mt-1">
                            Saturday - Thursday: 10:00 AM - 6:00 PM
                        </p>
                    </div>

                </div>

                <div className="bg-[#F5F5F2] rounded-xl p-5">
                    <h3 className="font-semibold text-[#302b43] mb-3">
                        Need Assistance?
                    </h3>

                    <p className="text-sm text-[#81788e] mb-4">
                        Our team can assist you with ticket purchases, payment issues,
                        cancellations, and event information.
                    </p>

                    <a
                        href="mailto:support@shiguang.com"
                        className="inline-block bg-[#587795] hover:bg-[#486580] text-white px-5 py-2.5 rounded-lg text-sm transition"
                    >
                        Contact Support
                    </a>
                </div>

            </div>
        </div>
    );
}


// ================= ABOUT =================

export function About() {
    return (
        <div id="about" className="min-h-screen w-11/12 mx-auto mt-8">

            <h2 className="text-2xl font-semibold text-[#302b43] mb-3">
                About ShiGuang
            </h2>

            <p className="text-[#81788e] leading-7 mb-5">
                ShiGuang is an online event ticket booking platform designed to make
                discovering and attending events easier. From live concerts and
                cultural festivals to seminars and special gatherings, we bring
                exciting experiences together in one place.
            </p>

            <p className="text-[#81788e] leading-7 mb-6">
                Our goal is to provide a simple and reliable booking experience.
                Users can explore upcoming events, compare ticket categories,
                select their preferred seats, and complete payments securely
                through our online booking system.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

                <div className="bg-[#F5F5F2] rounded-xl p-5">
                    <h3 className="font-semibold text-[#587795] mb-2">
                        Our Mission
                    </h3>
                    <p className="text-sm text-[#81788e]">
                        Making event discovery and ticket booking simple and accessible.
                    </p>
                </div>

                <div className="bg-[#F5F5F2] rounded-xl p-5">
                    <h3 className="font-semibold text-[#587795] mb-2">
                        Our Vision
                    </h3>
                    <p className="text-sm text-[#81788e]">
                        Connecting people with memorable experiences through events.
                    </p>
                </div>

                <div className="bg-[#F5F5F2] rounded-xl p-5">
                    <h3 className="font-semibold text-[#587795] mb-2">
                        Our Promise
                    </h3>
                    <p className="text-sm text-[#81788e]">
                        A smooth, convenient, and transparent ticket booking experience.
                    </p>
                </div>

            </div>
        </div>
    );
}