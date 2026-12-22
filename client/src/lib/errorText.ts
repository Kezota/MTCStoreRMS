import { isAxiosError } from "axios";

// What to tell the user: the server's own message, or that the signal is bad
export const errorText = (error: unknown, fallback: string): string => {
  if (!isAxiosError(error)) return fallback;
  if (!error.response) return `${fallback}. Cek internet, lalu coba lagi.`;
  return error.response.data?.message || fallback;
};
