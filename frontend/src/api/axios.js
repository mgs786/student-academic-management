import axios from "axios";

// Reusable axios client
const api = axios.create({
  baseURL: import.meta.env.VITE_SERVER_ORIGIN,
  withCredentials: true, // Attach cookies to cross-origin requests
});

export default api;
