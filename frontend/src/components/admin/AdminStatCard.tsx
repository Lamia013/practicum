
interface AdminStatCardProps {
    title: string;
    value: string | number;
    icon: string;
    color: string;
    description?: string;
}

function AdminStatCard({
    title,
    value,
    icon,
    color,
    description
}: AdminStatCardProps) {
    return (
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm hover:shadow-md transition">

            <div className="flex items-center justify-between">
                <div>
                    <p className="text-sm text-gray-500">{title}</p>

                    <h3 className="text-2xl font-bold text-[#302447] mt-2">
                        {value}
                    </h3>
                </div>

                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
                    <i className={`fa-solid ${icon} text-xl`} />
                </div>
            </div>

            {description && (
                <p className="text-xs text-gray-400 mt-4">
                    {description}
                </p>
            )}
        </div>
    );
}

export default AdminStatCard;
