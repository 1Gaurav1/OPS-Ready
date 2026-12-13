import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

export function getErrorMessage(error, fallback = 'An unexpected error occurred.') {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (Array.isArray(error?.response?.data?.errors) && error.response.data.errors.length > 0) {
    return error.response.data.errors[0].message || fallback;
  }
  if (error?.message) {
    return error.message;
  }
  return fallback;
}
