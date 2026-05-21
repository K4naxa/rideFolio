import axios, { AxiosError, type AxiosRequestConfig } from "axios";
import { useToast } from "@nuxt/ui/composables";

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
  const toast = useToast();
  const apiError = error.response?.data;
  if (!apiError?.code) return false;
  switch (apiError.code) {
    case ErrorCodes.DATABASE_LIMIT_EXCEEDED:
      toast.add({
        title: "Fair-use Limit Exceeded",
        description: "Please contact support.",
        color: "error",
      });

      return true;
    case ErrorCodes.VEHICLE_LIMIT_EXCEEDED:
      toast.add({
        title: "Vehicle Limit Reached",
        description: "Please upgrade your plan to add more vehicles.",
        color: "error",
      });

      return true;
    case ErrorCodes.FORBIDDEN:
      toast.add({
        title: "Access Denied",
        description: "You don't have permission for this action.",
        color: "error",
      });
      return true;
    default:
      return false;
  }
}
