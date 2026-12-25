import { Link } from "react-router-dom";

function EventCard({ event }) {
    return (
        <div className="flex w-full min-w-0 relative">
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
                    <button
                        type="button"
                        className="absolute top-2 right-2 z-20 flex items-center justify-center
                w-9 h-9 rounded-full bg-black/45 text-white
                hover:scale-125 transition duration-300
                disabled:opacity-50"
                    >
                        <i className={`${5 > 7 ? "fa-solid text-red-500" : "fa-regular text-white"} fa-heart text-base drop-shadow-md transition duration-300`}></i>
                    </button>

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



        </div>
    );
}
export default EventCard;