import EventCard from "./eventCard";
import FeaturedEventCard from "./featuredEventCard";

interface Event {
    _id: string;
    title: string;
    venue: string;
    location: string;
    category: string;
    image: string;
    eventDate: string;
    price: number;
}

interface EventCategoryProps {
    category: string;
    events: Event[];
    onViewAll: (category: string) => void;
}

function EventCategory({
    category,
    events,
    onViewAll
}: EventCategoryProps) {

    if (events.length === 0) return null;

    return (
        <div className="mx-auto w-11/12 mt-8 bg-[#fffdfd] border border-gray-200 rounded-lg">

            <div className="flex justify-between items-center py-2 px-2">

                <h2 className="text-[#4D4D4D] text-2xl font-bold">
                    {category}
                </h2>

                <button
                    type="button"
                    onClick={() => onViewAll(category)}
                    className="text-sm text-[#9b9b9b] font-semibold cursor-pointer hover:text-[#587795]"
                >
                    View all
                </button>

            </div>

            <div className="grid grid-cols-[0.6fr_2.5fr] px-2 py-2 gap-2">

                <FeaturedEventCard event={events[0]} />

                <div className="ml-2 grid grid-cols-3 px-2 gap-2">

                    {events.slice(1, 7).map(event => (
                        <EventCard
                            key={event._id}
                            event={event}
                        />
                    ))}

                </div>

            </div>
        </div>
    );
}

export default EventCategory;