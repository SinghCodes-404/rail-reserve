// Custom hook: useBookingHistory
// Manages booking history in browser's localStorage
// Persists bookings across page refreshes and browser restarts
// Provides CRUD operations: add, remove, clear

import { useState, useEffect } from 'react';

// Key used in localStorage to store booking history
const STORAGE_KEY = 'railway_booking_history';

export function useBookingHistory() {
  // State: array of booking objects from localStorage
  const [history, setHistory] = useState([]);

  // Effect: Load booking history from localStorage on component mount
  useEffect(() => {
    try {
      // Attempt to read from localStorage
      const stored = localStorage.getItem(STORAGE_KEY);

      // If nothing was stored, stored will be null
      if (stored) {
        // Parse the JSON string back into an array of objects
        const parsed = JSON.parse(stored);
        // Set state with the loaded data
        setHistory(Array.isArray(parsed) ? parsed : []);
      }
    } catch (error) {
      // localStorage can fail if:
      // 1. Browser storage is full
      // 2. Data was corrupted (invalid JSON)
      // 3. Browser storage is disabled
      // In all cases, just log and continue with empty history
      console.error('⚠️ Failed to load booking history:', error);
      setHistory([]);
    }
  }, []);

  /**
   * Add a new booking to history
   * @param {Object} bookingData - Booking to add
   * Shape: { pnr, name, age, gender, preference, status, berthNumber?, berthType?, racSlot?, wlPosition? }
   */
  const addBooking = (bookingData) => {
    try {
      // Create new booking object with timestamp
      const newBooking = {
        ...bookingData,
        // Add current timestamp in ISO format for booking reference
        bookedAt: new Date().toISOString(),
      };

      // Prepend new booking to array (newest first)
      const updated = [newBooking, ...history];

      // Update React state
      setHistory(updated);

      // Persist to localStorage
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

      console.log('✅ Booking added to history:', newBooking.pnr);
    } catch (error) {
      console.error('❌ Failed to add booking:', error);
      // Could throw here or silently fail depending on UX requirements
      // For now, silently fail so app continues to work
    }
  };

  /**
   * Remove a booking from history by PNR
   * @param {string} pnr - 6-digit PNR to remove
   */
  const removeBooking = (pnr) => {
    try {
      // Filter out booking with matching PNR
      const updated = history.filter((booking) => booking.pnr !== pnr);

      // Update React state
      setHistory(updated);

      // Persist to localStorage
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

      console.log('✅ Booking removed from history:', pnr);
    } catch (error) {
      console.error('❌ Failed to remove booking:', error);
    }
  };

  /**
   * Clear all bookings from history
   */
  const clearHistory = () => {
    try {
      // Set state to empty array
      setHistory([]);

      // Remove from localStorage entirely
      localStorage.removeItem(STORAGE_KEY);

      console.log('✅ Booking history cleared');
    } catch (error) {
      console.error('❌ Failed to clear history:', error);
    }
  };

  // Return object with history and all operations
  // Components can destructure: const { history, addBooking, removeBooking, clearHistory } = useBookingHistory()
  return {
    history,         // Array of booking objects
    addBooking,      // Function to add new booking
    removeBooking,   // Function to remove booking by PNR
    clearHistory,    // Function to clear all bookings
  };
}

