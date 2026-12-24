import { Link } from "react-router-dom";

function EventCard({ event }) {
    return (
        <div className="flex w-full min-w-0">
            <Link
                to={`/event/${event._id}`}
                className="flex w-full min-w-0"
            >

                <div className="w-1/2 h-[26vh] shrink-0 overflow-hidden relative rounded-xl">

                    <img
                        src={event.image}
                        alt={event.title}
                        className="w-full h-full object-cover transition-transform duration-500 ease-out hover:scale-110"
                    />

                </div>

                <div className="flex flex-col justify-between font-semibold text-[10px] pl-2 min-h-[26vh] py-1 flex-1 min-w-0">

                    <h5 className="text-[12px] leading-4">
                        {event.title}
                    </h5>

                    <p className="leading-4 text-[#9b9b9b] font-light">
                        {event.venue}
                    </p>

                    <div className="leading-4 text-[#9b9b9b] font-light">
                        <p>{new Date(event.eventDate).toLocaleDateString("en-GB")}</p>
                        <p>{event.location}</p>
                    </div>

                    <p className="text-[12px]">
                        ৳{event.price} onwards
                    </p>

                </div>

            </Link>

            <button
                onClick={() => console.log("Favorite:", event._id)}
                className="absolute top-2 right-2 z-10 text-white/80 hover:text-red-300 transition duration-300"
            >
                <i className="fa-regular fa-heart drop-shadow-md"></i>
            </button>

        </div>
    );
}
export default EventCard;