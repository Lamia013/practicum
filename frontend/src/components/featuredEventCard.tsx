import { Link } from "react-router-dom";

function FeaturedEventCard({ event }) {
    return (
        <div className="w-full relative">
            <Link to={`/event/${event._id}`}>

                <img
                    src={event.image}
                    alt={event.title}
                    className="w-full h-full rounded-xl object-cover"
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
                <div className="absolute bottom-0 left-0 w-full bg-black/60 text-white p-4 rounded-b-xl">

                    <h3 className="text-base font-medium leading-5">
                        {event.title}
                    </h3>

                    <p className="text-sm mt-3">
                        <span className="font-semibold text-lg">
                            ৳{event.price}
                        </span> onwards
                    </p>

                </div>

            </Link>
        </div>
    );
}

export default FeaturedEventCard;