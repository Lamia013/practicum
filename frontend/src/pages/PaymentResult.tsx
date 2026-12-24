
import { useSearchParams, useNavigate } from "react-router-dom";

function PaymentResult() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const status = searchParams.get("status");
    const tranId = searchParams.get("tranId");

    const isSuccess = status === "success";

    return (
        <div className="min-h-[70vh] flex items-center justify-center bg-white px-5">
            <div className="w-full max-w-md text-center border border-[#E8E7E3] rounded-xl p-8">

                <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5 ${
                    isSuccess ? "bg-green-100" : "bg-yellow-100"
                }`}>
                    <i className={`fa-solid ${
                        isSuccess
                            ? "fa-check text-green-600"
                            : "fa-clock text-yellow-600"
                    } text-2xl`} />
                </div>

                <h1 className="text-xl font-semibold text-[#302447]">
                    {isSuccess ? "Payment Successful!" : "Payment Status"}
                </h1>

                <p className="text-sm text-[#777777] mt-3 leading-6">
                    {isSuccess
                        ? "Your payment has been verified. Your tickets have been confirmed."
                        : "We could not confirm your payment from this page. Please check your payment status or contact support."}
                </p>

                {tranId && (
                    <div className="bg-[#F5F5F2] rounded-lg p-3 mt-5">
                        <p className="text-[10px] text-[#999999] mb-1">
                            TRANSACTION ID
                        </p>
                        <p className="text-xs font-medium text-[#302447] break-all">
                            {tranId}
                        </p>
                    </div>
                )}

                <button
                    onClick={() => navigate("/profile")}
                    className="w-full bg-[#587795] hover:bg-[#45647F] text-white rounded-full py-3 mt-6 text-sm font-semibold"
                >
                    View My Tickets
                </button>

                <button
                    onClick={() => navigate("/events")}
                    className="text-sm text-[#587795] hover:underline mt-4"
                >
                    Browse Events
                </button>
            </div>
        </div>
    );
}

export default PaymentResult;
