import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";

function Navbar() {
    const [isLoggedIn, setIsLoggedIn] = useState(
        !!localStorage.getItem("token")
    );

    useEffect(() => {
        const checkLogin = () => {
            setIsLoggedIn(!!localStorage.getItem("token"));
        };

        window.addEventListener("authChanged", checkLogin);

        return () => {
            window.removeEventListener("authChanged", checkLogin);
        };
    }, []);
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

                        <NavLink to="/events" className={navClass}>
                            Events
                        </NavLink>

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
                    <div className="flex items-center bg-[#F5F5F2] border border-[#E8E7E3] rounded-full px-4 py-2">
                        <i className="fa-solid fa-magnifying-glass text-[#81788e]"></i>
                        <input
                            type="text"
                            placeholder="Search events..."
                            className="bg-transparent outline-none ml-2 w-32 text-sm"
                        />
                    </div>

                    {/* USER LINKS */}
                    <div className="flex items-center gap-5 text-sm">

                        <Link
                            to={isLoggedIn ? "/profile" : "/authentication"}
                            className="hover:text-[#587795]"
                        >
                            <i className="fa-regular fa-user mr-1"></i>
                            Profile
                        </Link>

                        <Link to="/favorites" className="hover:text-[#587795]">
                            <i className="fa-regular fa-heart mr-1"></i>
                            Favorites
                        </Link>

                        <Link to="/tickets" className="hover:text-[#587795]">
                            <i className="fa-solid fa-ticket mr-1"></i>
                            Tickets
                        </Link>

                    </div>

                </div>
            </div>
        </div>
    );
}


// ================= VENUE =================

export function Venue() {
    return (
        <div id="venue" className="min-h-screen w-11/12 mx-auto mt-8">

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

export default Navbar;