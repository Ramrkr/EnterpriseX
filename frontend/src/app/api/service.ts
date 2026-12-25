import axios from 'axios';

export const api_baseURL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api").replace(/\/+$/, "");

export const API = axios.create({
    baseURL:api_baseURL
});
