
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Navbar, { Venue, Contact, About } from "./components/navbar";
import Footer from "./components/footer";

import Home from "./pages/home";
import Profile from "./pages/profile";
import Authentication from "./pages/authentication";
import EventDetails from "./components/eventDetails";
import SeatSelection from "./components/seatSelection";

function App() {
    return (
        <BrowserRouter>

            <Navbar />

            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/events" element={<Home />} />
                <Route path="/event/:id" element={<EventDetails />} />
                <Route path="/venue" element={<Venue />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/about" element={<About />} />
                <Route
                    path="/seat-selection"
                    element={<SeatSelection />}
                />
                <Route path="/profile" element={<Profile />} />
                <Route path="/authentication" element={<Authentication />} />
            </Routes>
            <div className="fixed bottom-4 right-4 z-50 rounded-lg bg-white border border-gray-200 shadow-lg px-4 py-3">
                {localStorage.getItem("token") ? (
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

        </BrowserRouter>
    );
}

export default App;


// import { BrowserRouter, Routes, Route } from "react-router-dom";

// import Navbar from "./components/navbar";
// import Footer from "./components/footer";
// import Home from "./pages/home";
// import Profile from "./pages/profile";

// function App() {
//     return (
//         <BrowserRouter>
//             <Navbar />

//             <Routes>
//                 <Route path="/" element={<Home />} />
//                 <Route path="/events" element={<Home />} />
//                 <Route path="/profile" element={<Profile />} />
//             </Routes>

//             <Footer />
//         </BrowserRouter>
//     );
// }

// export default App;
