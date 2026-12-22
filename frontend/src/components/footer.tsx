function footer() {
    return (
        <div className="bg-[#263238] text-white mx-auto mt-8">

            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center w-11/12 mx-auto py-12 gap-10">

                {/* Left Side */}
                <div className="lg:w-4/12 flex flex-col items-start gap-7">

                    {/* Logo */}
                    <div className="flex items-center gap-3">
                        <img
                            src="/public/assets/img/Icon-11.png"
                            alt="ShiGuang logo"
                            className="w-10 h-10 object-contain"
                        />
                        <h1 className="text-2xl font-bold">ShiGuang</h1>
                    </div>

                    {/* Copyright */}
                    <div className="text-sm text-gray-300">
                        <p>Copyright &copy; 2026 ShiGuang.</p>
                        <p>All rights reserved.</p>
                    </div>

                    {/* Social Media */}
                    <div className="flex text-2xl gap-4">
                        <a href="https://www.facebook.com/" target="_blank" rel="noreferrer">
                            <i className="fa-brands fa-facebook"></i>
                        </a>
                        <a href="https://www.x.com/" target="_blank" rel="noreferrer">
                            <i className="fa-brands fa-twitter"></i>
                        </a>
                        <a href="https://www.instagram.com/" target="_blank" rel="noreferrer">
                            <i className="fa-brands fa-instagram"></i>
                        </a>
                        <a href="https://www.youtube.com/" target="_blank" rel="noreferrer">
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
                            <a href="/about" className="hover:text-white">About Us</a>
                            <a href="#" className="hover:text-white">Blog</a>
                            <a href="/contact" className="hover:text-white">Contact</a>
                            <a href="#" className="hover:text-white">Pricing</a>
                        </div>
                    </div>

                    {/* Support */}
                    <div className="flex flex-col gap-4">
                        <h5 className="text-xl font-bold">Support</h5>

                        <div className="text-sm font-semibold flex flex-col gap-3 text-gray-300">
                            <a href="#" className="hover:text-white">Help Center</a>
                            <a href="#" className="hover:text-white">Terms of Service</a>
                            <a href="#" className="hover:text-white">Legal Policy</a>
                            <a href="#" className="hover:text-white">Privacy Policy</a>
                        </div>
                    </div>

                    {/* Newsletter */}
                    <div className="col-span-2 sm:col-span-1">
                        <h5 className="text-xl font-bold">Stay up to Date</h5>

                        <div className="mt-5 flex items-center">
                            <input
                                type="email"
                                placeholder="Your Email Address"
                                className="border border-gray-500 rounded-lg text-sm px-4 py-3 bg-transparent outline-none w-full min-w-0"
                            />

                            <button className="-ml-10 text-white hover:text-[#B18D58] transition">
                                <i className="fa-solid fa-paper-plane"></i>
                            </button>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}

export default footer;