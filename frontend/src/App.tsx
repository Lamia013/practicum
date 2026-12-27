
import {
    BrowserRouter,
    Routes,
    Route,
    useLocation
} from "react-router-dom";

import Navbar, { Venue, Contact, About } from "./components/navbar";
import Footer from "./components/footer";

import Home from "./pages/home";
import Profile from "./pages/profile";
import Authentication from "./pages/authentication";
import EventDetails from "./components/eventDetails";
import SeatSelection from "./components/seatSelection";
import Payment from "./pages/payment";
import PaymentResult from "./pages/PaymentResult";

import AdminUsers from "./pages/admin/AdminUsers";
import AdminLogin from "./pages/admin/adminLogin";
import AdminDashboard from "./pages/admin/adminDashboard";
import AdminOrganizations from "./pages/admin/AdminOrganizations";
import AdminEvents from "./pages/admin/AdminEvents";
import AdminTickets from "./pages/admin/AdminTickets";
import AdminFeedback from "./pages/admin/AdminFeedback";

import OrganizationDashboard from "./pages/OrganizationDashboard";

function AppContent() {
    const location = useLocation();

    const isAdminPage = location.pathname.startsWith("/admin");
    const isOrganizationPage = location.pathname.startsWith("/organization");

    return (
        <>
            {!isAdminPage && !isOrganizationPage && <Navbar />}

            <Routes>

                {/* CUSTOMER PAGES */}
                <Route path="/" element={<Home />} />
                <Route path="/events" element={<Home />} />
                <Route path="/event/:id" element={<EventDetails />} />
                <Route path="/venue" element={<Venue />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/about" element={<About />} />

                <Route path="/seat-selection" element={<SeatSelection />} />
                <Route path="/payment" element={<Payment />} />
                <Route path="/payment/result" element={<PaymentResult />} />

                <Route path="/profile" element={<Profile />} />
                <Route path="/authentication" element={<Authentication />} />

                {/* ADMIN PAGES */}
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/users" element={<AdminUsers />} />
                <Route path="/admin/organizations" element={<AdminOrganizations />} />
                <Route path="/admin/events" element={<AdminEvents />} />
                <Route path="/admin/tickets" element={<AdminTickets />} />
                <Route path="/admin/feedback" element={<AdminFeedback />} />

                {/* ORGANIZATION PAGES */}
                <Route
                    path="/organization"
                    element={<OrganizationDashboard />}
                />

                {/* UNKNOWN ADMIN PAGE */}
                <Route
                    path="/admin/*"
                    element={
                        <div className="min-h-screen flex items-center justify-center bg-[#F5F5F2]">
                            <div className="text-center">
                                <h2 className="text-2xl font-bold text-[#302447]">
                                    Page coming soon
                                </h2>

                                <p className="text-gray-500 mt-2">
                                    This management section has not been implemented yet.
                                </p>
                            </div>
                        </div>
                    }
                />

            </Routes>

            {/* LOGIN STATUS + FOOTER */}
            {!isAdminPage && !isOrganizationPage && (
                <>
                    <div className="fixed bottom-4 right-4 z-50 rounded-lg bg-white border border-gray-200 shadow-lg px-4 py-3">

                        {localStorage.getItem("token") ||
                         localStorage.getItem("adminToken") ||
                         localStorage.getItem("orgToken") ? (

                            <p className="text-green-600 font-semibold">
                                ● Logged In
                            </p>

                        ) : (

                            <p className="text-red-500 font-semibold">
                                ● Not Logged In
                            </p>

                        )}

                    </div>

                    <Footer />
                </>
            )}

        </>
    );
}

function App() {
    return (
        <BrowserRouter>
            <AppContent />
        </BrowserRouter>
    );
}

export default App;