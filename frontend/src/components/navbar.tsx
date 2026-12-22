import { useState } from "react";
import Home from "../pages/Home";

function Navbar() {
    const [activeTab, setActiveTab] = useState("home");

    const handleNavigation = (tab: string) => {
        setActiveTab(tab);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    return (
        <div className="min-h-screen bg-[#FDFDFC] text-[#424B56]">

            {/* NAVBAR */}
            <div className="w-11/12 mx-auto py-6 border-b border-[#E8E7E3]">

                <div className="flex flex-wrap items-center justify-between gap-5">

                    {/* LOGO */}
                    <div
                        onClick={() => handleNavigation("home")}
                        className="text-3xl font-bold cursor-pointer"
                    >
                        <span className="text-[#587795]">Shi</span>
                        <span className="text-[#B18D58]">Guang</span>
                    </div>

                    {/* NAVIGATION LINKS */}
                    <div className="flex flex-wrap items-center gap-7 text-sm font-medium">

                        <button
                            onClick={() => handleNavigation("home")}
                            className={`relative pb-2 cursor-pointer transition-colors duration-300
                            after:content-[''] after:absolute after:bottom-0 after:left-0
                            after:h-[2px] after:bg-[#B18D58]
                            after:transition-all after:duration-500
                            ${activeTab === "home"
                                    ? "text-[#302447] after:w-full"
                                    : "text-[#424B56] after:w-0 hover:text-[#587795] hover:after:w-full"
                                }`}
                        >
                            Home
                        </button>

                        <button
                            onClick={() => handleNavigation("events")}
                            className={`relative pb-2 cursor-pointer transition-colors duration-300
                            after:content-[''] after:absolute after:bottom-0 after:left-0
                            after:h-[2px] after:bg-[#B18D58]
                            after:transition-all after:duration-500
                            ${activeTab === "events"
                                    ? "text-[#302447] after:w-full"
                                    : "text-[#424B56] after:w-0 hover:text-[#587795] hover:after:w-full"
                                }`}
                        >
                            Events
                        </button>

                        <button
                            onClick={() => handleNavigation("venue")}
                            className={`relative pb-2 cursor-pointer transition-colors duration-300
                            after:content-[''] after:absolute after:bottom-0 after:left-0
                            after:h-[2px] after:bg-[#B18D58]
                            after:transition-all after:duration-500
                            ${activeTab === "venue"
                                    ? "text-[#302447] after:w-full"
                                    : "text-[#424B56] after:w-0 hover:text-[#587795] hover:after:w-full"
                                }`}
                        >
                            Venue
                        </button>

                        <button
                            onClick={() => handleNavigation("contact")}
                            className={`relative pb-2 cursor-pointer transition-colors duration-300
                            after:content-[''] after:absolute after:bottom-0 after:left-0
                            after:h-[2px] after:bg-[#B18D58]
                            after:transition-all after:duration-500
                            ${activeTab === "contact"
                                    ? "text-[#302447] after:w-full"
                                    : "text-[#424B56] after:w-0 hover:text-[#587795] hover:after:w-full"
                                }`}
                        >
                            Contact Us
                        </button>

                        <button
                            onClick={() => handleNavigation("about")}
                            className={`relative pb-2 cursor-pointer transition-colors duration-300
                            after:content-[''] after:absolute after:bottom-0 after:left-0
                            after:h-[2px] after:bg-[#B18D58]
                            after:transition-all after:duration-500
                            ${activeTab === "about"
                                    ? "text-[#302447] after:w-full"
                                    : "text-[#424B56] after:w-0 hover:text-[#587795] hover:after:w-full"
                                }`}
                        >
                            About Us
                        </button>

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

                        <button className="hover:text-[#587795]">
                            <i className="fa-regular fa-user mr-1"></i>
                            Profile
                        </button>

                        <button className="hover:text-[#587795]">
                            <i className="fa-regular fa-heart mr-1"></i>
                            Favorites
                        </button>

                        <button className="hover:text-[#587795]">
                            <i className="fa-solid fa-ticket mr-1"></i>
                            Tickets
                        </button>

                    </div>

                </div>
            </div>


            {/* PAGE CONTENT */}

            {/* HOME */}
            {activeTab === "home" && <Home />}

            {/* EVENTS */}
            {activeTab === "events" && <Home />}

            {/* VENUE */}
            {activeTab === "venue" && (
                <div id="venue" className="w-11/12 mx-auto mt-8">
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
                                <p className="text-sm text-[#81788e] mt-1">
                                    Uttara, Dhaka
                                </p>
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
                                <p className="text-sm text-[#81788e] mt-1">
                                    Gulshan, Dhaka
                                </p>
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
            )}


            {/* CONTACT US */}
            {activeTab === "contact" && (
                <div id="contact" className="w-11/12 mx-auto mt-8">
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
                                <h3 className="font-semibold text-[#302b43]">
                                    Email Address
                                </h3>
                                <p className="text-sm text-[#81788e] mt-1">
                                    support@shiguang.com
                                </p>
                            </div>

                            <div>
                                <h3 className="font-semibold text-[#302b43]">
                                    Phone Number
                                </h3>
                                <p className="text-sm text-[#81788e] mt-1">
                                    +880 1700-123456
                                </p>
                            </div>

                            <div>
                                <h3 className="font-semibold text-[#302b43]">
                                    Office Address
                                </h3>
                                <p className="text-sm text-[#81788e] mt-1">
                                    House 12, Road 5, Sector 4, Uttara, Dhaka, Bangladesh
                                </p>
                            </div>

                            <div>
                                <h3 className="font-semibold text-[#302b43]">
                                    Office Hours
                                </h3>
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
            )}


            {/* ABOUT US */}
            {activeTab === "about" && (
                <div id="about" className="w-11/12 mx-auto mt-8">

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
            )}

        </div>
    );
}

export default Navbar;