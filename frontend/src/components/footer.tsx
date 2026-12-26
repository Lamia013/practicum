import { useState } from "react";
import { Link } from "react-router-dom";

function Footer() {
    const [email, setEmail] = useState("");
    const [subscribed, setSubscribed] = useState(false);

    const handleNewsletter = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!email.trim()) return;

        // Frontend-only newsletter confirmation.
        setSubscribed(true);
        setEmail("");
    };

    const contactEmail = "lamiaj2002@gmail.com"; 

    const emailLink = (subject: string) =>
        `https://mail.google.com/mail/u/0/?view=cm&fs=1&to=${contactEmail}&su=${encodeURIComponent(subject)}`;
    return (
        <footer className="bg-[#263238] text-white mx-auto mt-8">

            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center w-11/12 mx-auto py-12 gap-10">

                {/* Left Side */}
                <div className="lg:w-4/12 flex flex-col items-start gap-7">

                    {/* Logo */}
                    <Link to="/" className="flex items-center gap-3 group">
                        <img
                            src="/assets/img/Icon-11.png"
                            alt="ShiGuang logo"
                            className="w-10 h-10 object-contain"
                        />

                        <h1 className="text-2xl font-bold group-hover:text-[#B18D58] transition">
                            ShiGuang
                        </h1>
                    </Link>

                    {/* Copyright */}
                    <div className="text-sm text-gray-300">
                        <p>Copyright &copy; 2026 ShiGuang.</p>
                        <p>All rights reserved.</p>
                    </div>

                    {/* Social Media */}
                    <div className="flex text-2xl gap-5">

                        <a
                            href="https://www.facebook.com/"
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Facebook"
                            className="hover:text-[#B18D58] transition"
                        >
                            <i className="fa-brands fa-facebook"></i>
                        </a>

                        <a
                            href="https://x.com/"
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="X"
                            className="hover:text-[#B18D58] transition"
                        >
                            <i className="fa-brands fa-twitter"></i>
                        </a>

                        <a
                            href="https://www.instagram.com/"
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Instagram"
                            className="hover:text-[#B18D58] transition"
                        >
                            <i className="fa-brands fa-instagram"></i>
                        </a>

                        <a
                            href="https://www.youtube.com/"
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="YouTube"
                            className="hover:text-[#B18D58] transition"
                        >
                            <i className="fa-brands fa-youtube"></i>
                        </a>

                    </div>

                </div>

                {/* Right Side */}
                <div className="w-full lg:w-7/12 grid grid-cols-2 sm:grid-cols-3 gap-8">

                    {/* Company */}
                    <div className="flex flex-col gap-4">

                        <h5 className="text-xl font-bold">Company</h5>

                        <div className="text-sm font-semibold flex flex-col gap-3 text-gray-300">

                            <Link
                                to="/about"
                                className="hover:text-[#B18D58] transition"
                            >
                                About Us
                            </Link>

                            <Link
                                to="/events"
                                className="hover:text-[#B18D58] transition"
                            >
                                Explore Events
                            </Link>

                            <Link
                                to="/contact"
                                className="hover:text-[#B18D58] transition"
                            >
                                Contact Us
                            </Link>

                            <Link
                                to="/venue"
                                className="hover:text-[#B18D58] transition"
                            >
                                Venue
                            </Link>

                        </div>
                    </div>

                    {/* Support */}
                    <div className="flex flex-col gap-4">

                        <h5 className="text-xl font-bold">Support</h5>

                        <div className="text-sm font-semibold flex flex-col gap-3 text-gray-300">

                            <a
                                href={emailLink("Help and Support")}
                                className="hover:text-[#B18D58] transition"
                            >
                                Help Center
                            </a>

                            <a
                                href={emailLink("Terms of Service Inquiry")}
                                className="hover:text-[#B18D58] transition"
                            >
                                Terms of Service
                            </a>

                            <a
                                href={emailLink("Legal Policy Inquiry")}
                                className="hover:text-[#B18D58] transition"
                            >
                                Legal Policy
                            </a>

                            <a
                                href={emailLink("Privacy Policy Inquiry")}
                                className="hover:text-[#B18D58] transition"
                            >
                                Privacy Policy
                            </a>

                        </div>
                    </div>

                    {/* Newsletter */}
                    <div className="col-span-2 sm:col-span-1">

                        <h5 className="text-xl font-bold">
                            Stay up to Date
                        </h5>

                        <p className="text-sm text-gray-300 mt-2">
                            Get updates about upcoming events.
                        </p>

                        <form
                            onSubmit={handleNewsletter}
                            className="mt-5"
                        >

                            <div className="flex items-center relative">

                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => {
                                        setEmail(e.target.value);
                                        setSubscribed(false);
                                    }}
                                    placeholder="Your Email Address"
                                    required
                                    className="border border-gray-500 rounded-lg text-sm px-4 py-3 bg-transparent outline-none w-full min-w-0 focus:border-[#B18D58] transition"
                                />

                                <button
                                    type="submit"
                                    aria-label="Subscribe to newsletter"
                                    className="absolute right-4 text-white hover:text-[#B18D58] transition"
                                >
                                    <i className="fa-solid fa-paper-plane"></i>
                                </button>

                            </div>

                            {subscribed && (
                                <p className="text-sm text-green-400 mt-3">
                                    <i className="fa-solid fa-circle-check mr-2"></i>
                                    Thank you! Your subscription has been received.
                                </p>
                            )}

                        </form>

                    </div>

                </div>
            </div>

        </footer>
    );
}

export default Footer;