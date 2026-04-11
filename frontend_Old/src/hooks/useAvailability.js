// Custom hook: useAvailability
// Polls the /api/status/summary endpoint every 10 seconds
// Provides live updates of train availability for the navbar counter
// Includes loading state, error handling, and manual refresh capability

import { useState, useEffect } from 'react';
import { getSummary } from '../api/statusApi';

export function useAvailability() {
  // State for availability data
  const [data, setData] = useState({
    availableBerths: 0,
    racOccupied: 0,
    racTotal: 0,
    wlOccupied: 0,
    wlTotal: 0,
    totalCapacity: 0,
  });

  // State for loading indicator (true while fetching)
  const [loading, setLoading] = useState(false);

  // State for error handling (null if no error, string with message if error)
  const [error, setError] = useState(null);

  // Function to manually refresh availability
  // Users can call this to update data on-demand
  const refetch = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getSummary();
      // Update state with fresh data
      setData(response);
    } catch (err) {
      // Log error for debugging
      console.error('🔄 Error fetching availability:', err);
      // Set error state so UI can show error message
      setError(err.message || 'Failed to fetch availability');
    } finally {
      // Always stop loading, even if error occurred
      setLoading(false);
    }
  };

  // Effect: Set up automatic polling on mount
  useEffect(() => {
    // Fetch immediately when component mounts
    refetch();

    // Set up interval to refetch every 10 seconds (10000 milliseconds)
    // This keeps the navbar counter live and updated
    const intervalId = setInterval(() => {
      refetch();
    }, 10000);

    // Return cleanup function
    // This is CRITICAL: when component unmounts, clear the interval
    // Otherwise the interval keeps running and causes memory leaks!
    return () => {
      clearInterval(intervalId);
    };
  }, []);

  // Return object with all data and functions
  // Components can destructure: const { data, loading, error, refetch } = useAvailability()
  return {
    data,        // Current availability data
    loading,     // true while fetching
    error,       // null or error message string
    refetch,     // Function to manually refresh
  };
}

