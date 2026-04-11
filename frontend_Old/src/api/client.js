// Axios instance configured for Railway Reservation API
// Proxy setup (vite.config.js) forwards /api requests to http://localhost:3001
// This file creates a reusable axios client with request/response interceptors

import axios from 'axios';

// Create axios instance
const client = axios.create({
  baseURL: '/api',  // Vite proxy handles forwarding to localhost:3001
  timeout: 10000,   // 10 second timeout for all requests
  headers: {
    'Content-Type': 'application/json',
  },
});

// REQUEST INTERCEPTOR
// Logs API calls in development for debugging
client.interceptors.request.use(
  (config) => {
    // In development, log the HTTP method and URL being called
    if (process.env.NODE_ENV === 'development') {
      console.log(`📡 ${config.method?.toUpperCase()} ${config.url}`);
    }
    return config;
  },
  (error) => {
    // If request setup fails, reject with the error
    return Promise.reject(error);
  }
);

// RESPONSE INTERCEPTOR
// Handles successful and failed responses consistently
client.interceptors.response.use(
  (response) => {
    // On success: return only the data (not the full axios response wrapper)
    // This simplifies usage: await api.booking.book() returns data directly
    return response.data;
  },
  (error) => {
    // On error: create a clean error message for the user
    // Try to get error message from the API response first
    const errorMessage =
      error.response?.data?.error ||           // API returned an error message
      error.response?.data?.message ||         // Or a message field
      error.message ||                         // Or axios error message
      'An error occurred';                     // Fallback

    // Create a new Error with the clean message and preserve the original error
    const cleanError = new Error(errorMessage);
    cleanError.originalError = error;
    cleanError.status = error.response?.status;

    return Promise.reject(cleanError);
  }
);

export default client;
