
import axios from "axios";

const BASE_URL =
    process.env.SSLCOMMERZ_IS_SANDBOX === "true"
        ? "https://sandbox.sslcommerz.com"
        : "https://securepay.sslcommerz.com";

interface SSLSessionResponse {
    status: string;
    failedreason?: string;
    GatewayPageURL?: string;
    sessionkey?: string;
}

interface SSLValidationResponse {
    status: string;
    tran_id?: string;
    val_id?: string;
    amount?: string;
    currency?: string;
    bank_tran_id?: string;
    risk_level?: string;
}

export const createSSLCommerzSession = async (
    paymentData: Record<string, string>
): Promise<SSLSessionResponse> => {
    const storeId = process.env.SSLCOMMERZ_STORE_ID;
    const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;

    if (!storeId || !storePassword) {
        throw new Error("SSLCommerz credentials are missing.");
    }

    const params = new URLSearchParams({
        ...paymentData,
        store_id: storeId,
        store_passwd: storePassword
    });

    const response = await axios.post<SSLSessionResponse>(
        `${BASE_URL}/gwprocess/v4/api.php`,
        params.toString(),
        {
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            }
        }
    );

    return response.data;
};

export const validateSSLCommerzPayment = async (
    valId: string
): Promise<SSLValidationResponse> => {
    const storeId = process.env.SSLCOMMERZ_STORE_ID;
    const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;

    if (!storeId || !storePassword) {
        throw new Error("SSLCommerz credentials are missing.");
    }

    const response = await axios.get<SSLValidationResponse>(
        `${BASE_URL}/validator/api/validationserverAPI.php`,
        {
            params: {
                val_id: valId,
                store_id: storeId,
                store_passwd: storePassword,
                format: "json"
            }
        }
    );

    return response.data;
};
