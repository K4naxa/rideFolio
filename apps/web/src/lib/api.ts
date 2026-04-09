import axios, { AxiosError, type AxiosRequestConfig } from "axios";
import { toast } from "vue-sonner";

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}
// Known error codes
export const ErrorCodes = {
  DATABASE_LIMIT_EXCEEDED: "DATABASE_LIMIT_EXCEEDED",
  VEHICLE_LIMIT_EXCEEDED: "VEHICLE_LIMIT_EXCEEDED",
  FORBIDDEN: "FORBIDDEN",
} as const;

const baseAPI = import.meta.env.VITE_API_URL || "";

export const api = axios.create({
  baseURL: `${baseAPI}/api`,
  withCredentials: true,

  // Multer expects file fields to have identical field names and not be indexed
  formSerializer: { indexes: null },
});

// TODO(human): extend fetchApi to forward query params to axios
export async function fetchApi<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const response = await api.get(url, config);
  return response.data;
}

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiError>) => {
    handleApiError(error);
    return Promise.reject(error);
  },
);

function handleApiError(error: AxiosError<ApiError>): boolean {
  const apiError = error.response?.data;
  if (!apiError?.code) return false;
  switch (apiError.code) {
    case ErrorCodes.DATABASE_LIMIT_EXCEEDED:
      toast.error("Fair-use Limit Exceeded", {
        description: "Please contact support.",
        duration: 8000,
      });
      return true;
    case ErrorCodes.VEHICLE_LIMIT_EXCEEDED:
      toast.error("Vehicle Limit Reached", {
        description: "Please upgrade your plan to add more vehicles.",
        action: { label: "Upgrade", onClick: () => {} },
        duration: 8000,
      });
      return true;
    case ErrorCodes.FORBIDDEN:
      toast.error("Access Denied", { description: apiError.message || "You don't have permission for this action." });
      return true;
    default:
      return false;
  }
}
