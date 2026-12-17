import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://192.168.0.2:8000/api";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

const PUBLIC_ENDPOINTS = [
  "/auth/send-otp/",
  "/auth/verify-otp/",
  "/auth/login/",
  "/auth/register/",
  "/auth/password-reset/request/",
  "/auth/password-reset/confirm/",
  "/auth/token/refresh/",
];

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (typeof window !== "undefined") {
      const url = config.url || "";
      const isPublic = PUBLIC_ENDPOINTS.some((endpoint) => url.includes(endpoint));
      if (!isPublic) {
        const token = window.localStorage.getItem("access_token");
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Automatic JWT refresh if access token expires (401)
let isRefreshing = false;
let refreshSubscribers: Array<(newToken: string | null) => void> = [];

function onTokenRefreshed(newToken: string | null) {
  refreshSubscribers.forEach((cb) => cb(newToken));
  refreshSubscribers = [];
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    if (
      typeof window !== "undefined" &&
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !PUBLIC_ENDPOINTS.some((ep) => originalRequest.url?.includes(ep))
    ) {
      originalRequest._retry = true;
      const refreshToken = window.localStorage.getItem("refresh_token");

      if (!refreshToken) {
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          refreshSubscribers.push((token) => {
            if (!token) {
              reject(error);
              return;
            }
            originalRequest.headers.Authorization = `Bearer ${token}`;
            resolve(apiClient(originalRequest));
          });
        });
      }

      isRefreshing = true;
      try {
        const res = await axios.post(`${API_BASE_URL}/auth/token/refresh/`, {
          refresh: refreshToken,
        });
        const nextAccess = res.data?.access;
        if (nextAccess) {
          window.localStorage.setItem("access_token", nextAccess);
          onTokenRefreshed(nextAccess);
          originalRequest.headers.Authorization = `Bearer ${nextAccess}`;
          return apiClient(originalRequest);
        }
        onTokenRefreshed(null);
      } catch {
        onTokenRefreshed(null);
        window.localStorage.removeItem("access_token");
        window.localStorage.removeItem("refresh_token");
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

// ==========================
// AUTHENTICATION & OTP API
// ==========================
export const sendPhoneOtp = async (phone_number: string) => {
  const response = await apiClient.post("/auth/send-otp/", { phone_number });
  return response.data;
};

export const verifyPhoneOtp = async (
  phone_number: string,
  otp_code: string
) => {
  const response = await apiClient.post("/auth/verify-otp/", {
    phone_number,
    otp_code,
  });
  return response.data;
};

export const loginUser = async (payload: {
  email: string;
  password: string;
}) => {
  const response = await apiClient.post("/auth/login/", payload);
  return response.data;
};

export interface RegisterPayload {
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  password: string;
  role: "CUSTOMER" | "RIDER";
  vehicle_type?: "BICYCLE" | "MOTORCYCLE" | "CAR";
}

export const registerUser = async (payload: RegisterPayload) => {
  const endpoints = ["/auth/register/", "/auth/signup/"];
  let lastError: unknown;

  for (const url of endpoints) {
    try {
      const response = await apiClient.post(url, payload);
      return response.data;
    } catch (err) {
      lastError = err;
      if (axios.isAxiosError(err) && err.response?.status === 404) {
        continue;
      }
      throw err;
    }
  }
  throw lastError;
};

export const fetchCurrentUser = async () => {
  const response = await apiClient.get("/auth/users/me/", { timeout: 10000 });
  return response.data;
};

// ==========================
// REAL-TIME NIN & ONBOARDING
// ==========================
export const verifyNinRealtime = async (ninNumber: string) => {
  const response = await apiClient.post("/auth/verify-nin/", {
    nin_number: ninNumber,
  });
  return response.data;
};

export const updateRiderProfile = async (profileData: {
  first_name?: string;
  last_name?: string;
  email?: string;
  nin_number?: string;
  vehicle_type?: string;
  residential_address?: string;
  plate_number?: string;
  vehicle_make?: string;
  vehicle_model?: string;
  vehicle_year?: string;
  vehicle_color?: string;
  emergency_full_name?: string;
  emergency_phone_number?: string;
  emergency_relationship?: string;
  bank_name?: string;
  account_number?: string;
  account_name?: string;
  live_selfieFile?: File;
  nin_cardFile?: File;
}) => {
  const formData = new FormData();

  Object.entries(profileData).forEach(([key, val]) => {
    if (val === undefined || val === null || val === "") return;
    if (key === "live_selfieFile" && val instanceof File) {
      formData.append("live_selfie", val);
    } else if (key === "nin_cardFile" && val instanceof File) {
      formData.append("nin_id_card_image", val);
    } else if (!key.endsWith("File")) {
      formData.append(key, String(val));
    }
  });

  const response = await apiClient.patch(
    "/auth/riders/onboarding/",
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
  return response.data;
};

// ==========================
// CUSTOMER BOOKING API
// ==========================
export const bookDeliveryOrder = async (orderData: {
  pickup_address: string;
  pickup_contact_name: string;
  pickup_contact_phone: string;
  dropoff_address: string;
  dropoff_contact_name: string;
  dropoff_contact_phone: string;
  descriptions?: string;
  package_type: string;
  required_vehicle: "BICYCLE" | "MOTORCYCLE" | "CAR";
  distance: string;
  estimated_earnings: number;
}) => {
  const response = await apiClient.post("/orders/book/", orderData);
  return response.data;
};

// ==========================
// RIDER DISPATCH & ACCEPTANCE API
// ==========================
export const fetchAvailableOrders = async () => {
  const response = await apiClient.get("/orders/available/");
  return response.data;
};

export const acceptOrder = async (orderId: number) => {
  const response = await apiClient.post(`/orders/${orderId}/accept/`);
  return response.data;
};

export const updateOrderStatus = async (
  orderId: number,
  status: "IN_TRANSIT" | "ARRIVED_DROPOFF" | "COMPLETED",
  pin?: string
) => {
  const payload: { status: string; dropoff_pin?: string } = { status };
  if (pin) payload.dropoff_pin = pin;

  const response = await apiClient.patch(`/orders/${orderId}/status/`, payload);
  return response.data;
};

export default apiClient;
