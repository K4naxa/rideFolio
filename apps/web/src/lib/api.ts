import axios, { AxiosError, type AxiosRequestConfig, isAxiosError } from "axios";
import { useToast } from "@nuxt/ui/composables";
import type { Ref } from "vue";

/**
 * True when the server says a resource isn't available to this user.
 *
 * 404 covers both "doesn't exist" and "not shared with you" — the API returns the same
 * NOT_FOUND_OR_ACCESS_DENIED for both on purpose, so it never leaks which one it was.
 * 400 covers an id that isn't a valid cuid, which only happens when the URL is malformed.
 * All three are the same story to the user: this thing isn't there for you.
 */
export function isResourceUnavailableError(error: unknown): boolean {
  const status = isAxiosError(error) ? error.response?.status : undefined;
  return status === 404 || status === 400;
}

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
  const apiError = error.response?.data;
  if (!apiError?.code) return false;
  // Called outside setup, so its inject() warns; only reach for it when a toast is due.
  const toast = useToast();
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

interface FormInstance {
  setErrors: (errors: { name: string; message: string }[]) => void;
  clear: () => void; // Optional: include this if you use formEl.value.clear() elsewhere
}
/**
 * Used to apply server errors to a form instances,
 * sets the general form error or fallback message
 *
 */
export function applyServerError(error: unknown, formEl: Ref<FormInstance | null>, formError: Ref<string | null>) {
  const data = (error as AxiosError<{ message?: string; field?: string }>).response?.data;
  // If the server returns a specific field to target
  if (!data?.field) {
    // set the general form error or fallback message
    formError.value = data?.message || "Something went wrong. Please try again.";
  } else {
    formEl.value?.setErrors([{ name: data.field, message: data.message ?? "Invalid value" }]);
  }
}
