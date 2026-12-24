import axios from "axios";
const BASE_URL = process.env.SSLCOMMERZ_IS_SANDBOX === "true"
    ? "https://sandbox.sslcommerz.com"
    : "https://securepay.sslcommerz.com";
export const createSSLCommerzSession = async (paymentData) => {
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
    const response = await axios.post(`${BASE_URL}/gwprocess/v4/api.php`, params.toString(), {
        headers: {
            "Content-Type": "application/x-www-form-urlencoded"
        }
    });
    return response.data;
};
export const validateSSLCommerzPayment = async (valId) => {
    const storeId = process.env.SSLCOMMERZ_STORE_ID;
    const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;
    if (!storeId || !storePassword) {
        throw new Error("SSLCommerz credentials are missing.");
    }
    const response = await axios.get(`${BASE_URL}/validator/api/validationserverAPI.php`, {
        params: {
            val_id: valId,
            store_id: storeId,
            store_passwd: storePassword,
            format: "json"
        }
    });
    return response.data;
};
