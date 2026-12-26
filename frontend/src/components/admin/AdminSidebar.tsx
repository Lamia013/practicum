
import { NavLink, useNavigate } from "react-router-dom";

function AdminSidebar() {
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminUser");
        navigate("/admin/login", { replace: true });
    };

    const links = [
        {
            name: "Overview",
            path: "/admin",
            icon: "fa-chart-pie"
        },
        {
            name: "Users",
            path: "/admin/users",
            icon: "fa-users"
        },
        {
            name: "Organizations",
            path: "/admin/organizations",
            icon: "fa-building"
        },
        {
            name: "Events",
            path: "/admin/events",
            icon: "fa-calendar-days"
        },
        {
            name: "Bookings",
            path: "/admin/tickets",
            icon: "fa-ticket"
        },
        {
            name: "Feedback",
            path: "/admin/feedback",
            icon: "fa-comments"
        }
    ];

    return (
        <aside className="w-64 min-h-screen bg-[#302447] text-white flex flex-col shrink-0">

            <div className="px-6 py-7 border-b border-white/10">
                <h1 className="text-3xl font-bold">
                    <span className="text-[#91B5D1]">Shi</span>
                    <span className="text-[#D2AE75]">Guang</span>
                </h1>

                <p className="text-xs text-gray-400 mt-2 tracking-widest uppercase">
                    Admin Panel
                </p>
            </div>

            <nav className="flex-1 px-4 py-6 space-y-2">
                <p className="text-xs uppercase tracking-widest text-gray-400 px-3 mb-4">
                    Main Menu
                </p>

                {links.map((link) => (
                    <NavLink
                        key={link.path}
                        to={link.path}
                        end={link.path === "/admin"}
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition ${
                                isActive
                                    ? "bg-[#587795] text-white"
                                    : "text-gray-300 hover:bg-white/10 hover:text-white"
                            }`
                        }
                    >
                        <i className={`fa-solid ${link.icon} w-5`} />
                        {link.name}
                    </NavLink>
                ))}
            </nav>

            <div className="p-4 border-t mt-auto border-white/10">
                <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-gray-300 hover:bg-red-500/20 hover:text-white transition text-sm"
                >
                    <i className="fa-solid fa-right-from-bracket w-5" />
                    Logout
                </button>
            </div>

        </aside>
    );
}

export default AdminSidebar;
