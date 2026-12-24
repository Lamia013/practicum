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

            <button
                onClick={() => console.log("Favorite:", event._id)}
                className="absolute top-3 right-3 z-10 text-white/80 hover:text-red-300 transition duration-300"
            >
                <i className="fa-regular fa-heart text-lg drop-shadow-md"></i>
            </button>

        </div>
    );
}

export default FeaturedEventCard;