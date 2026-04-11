// BookTicket.jsx - Main booking form page
// Two-column layout: booking form on left, result card on right
// Handles form validation, API calls, and booking history persistence

import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { bookTicket } from '../api/bookingApi';
import { useBookingHistory } from '../hooks/useBookingHistory';
import StatusBadge from '../components/ui/StatusBadge';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import ErrorMessage from '../components/ui/ErrorMessage';
import { formatBerthInfo, formatGender } from '../utils/formatters';

export default function BookTicket() {
  // ===== STATE MANAGEMENT =====

  // formData: Holds all form field values. Structure: { name, age, gender, preference }
  // Used to populate form inputs and send to API on submit
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    gender: '',
    preference: '', // Will be 'LOWER', 'MIDDLE', or 'UPPER'
  });

  // loading: Boolean flag. Set to true while API call is in progress.
  // Used to disable form, show spinner, and disable submit button
  const [loading, setLoading] = useState(false);

  // error: String containing error message. Set when validation fails or API call fails.
  // Displayed in red text below form fields or in ErrorMessage component
  const [error, setError] = useState(null);

  // validationErrors: Object with field-level validation errors
  // Keys: 'name', 'age', 'gender', 'preference'
  // Used to show inline error messages below each field
  const [validationErrors, setValidationErrors] = useState({});

  // bookingResult: Stores the API response after successful booking
  // Structure: { pnr, status, berthNumber?, berthType?, racSlot?, wlPosition?, promotions? }
  // When not null, shows the result card instead of the form
  const [bookingResult, setBookingResult] = useState(null);

  // useBookingHistory hook: Provides addBooking() function to persist booking to localStorage
  const { addBooking } = useBookingHistory();

  // ===== EVENT HANDLERS =====

  /**
   * Handle text/number input changes
   * Updates formData state with the new value
   */
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear validation error for this field when user starts typing
    if (validationErrors[name]) {
      setValidationErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  /**
   * Handle gender radio button change
   * Updates formData.gender with selected value
   */
  const handleGenderChange = (value) => {
    setFormData((prev) => ({
      ...prev,
      gender: value,
    }));
    if (validationErrors.gender) {
      setValidationErrors((prev) => ({
        ...prev,
        gender: '',
      }));
    }
  };

  /**
   * Handle preference (berth) card click
   * Updates formData.preference with selected berth type
   */
  const handlePreferenceChange = (value) => {
    setFormData((prev) => ({
      ...prev,
      preference: value,
    }));
    if (validationErrors.preference) {
      setValidationErrors((prev) => ({
        ...prev,
        preference: '',
      }));
    }
  };

  /**
   * Validate all form fields before submission
   * Returns true if all validations pass, false otherwise
   * Sets validationErrors state with field-specific errors
   */
  const validateForm = () => {
    const errors = {};

    // Name validation: required and at least 2 characters
    if (!formData.name.trim()) {
      errors.name = 'Passenger name is required';
    } else if (formData.name.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters';
    }

    // Age validation: required, must be number between 1-120
    if (!formData.age) {
      errors.age = 'Age is required';
    } else if (isNaN(formData.age) || formData.age < 1 || formData.age > 120) {
      errors.age = 'Age must be between 1 and 120';
    }

    // Gender validation: must select one
    if (!formData.gender) {
      errors.gender = 'Please select a gender';
    }

    // Preference validation: must select one berth type
    if (!formData.preference) {
      errors.preference = 'Please select a seat preference';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  /**
   * Handle form submission
   * Validates, calls API, saves to history, and shows result
   */
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Clear previous errors
    setError(null);

    // Validate form before proceeding
    if (!validateForm()) {
      setError('Please fix the errors above before booking');
      return;
    }

    // Set loading state and make API call
    setLoading(true);

    try {
      // Call booking API with form data
      const result = await bookTicket(formData);

      // Save booking to localStorage history using the hook
      addBooking({
        ...formData,
        ...result, // Includes pnr, status, berthNumber, etc.
      });

      // Show the result card (replaces form)
      setBookingResult(result);

      // Clear the form for potential future use
      setFormData({
        name: '',
        age: '',
        gender: '',
        preference: '',
      });
    } catch (err) {
      // Set error message from API or default message
      setError(err.message || 'Failed to book ticket. Please try again.');
    } finally {
      // Always clear loading state
      setLoading(false);
    }
  };

  /**
   * Reset the page to show form again
   * User clicks "Book Another Ticket" on result card
   */
  const handleBookAnother = () => {
    setBookingResult(null);
    setError(null);
    setValidationErrors({});
  };

  /**
   * Check if lower berth should be recommended to user
   * Senior passengers (60+) or female passengers get priority
   */
  const shouldShowLowerBerthTip =
    (formData.age && parseInt(formData.age) >= 60) || formData.gender === 'F';

  // ===== RENDER RESULT CARD (shown after successful booking) =====

  if (bookingResult) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-8 px-4">
        <div className="max-w-2xl mx-auto">
          {/* Success card container */}
          <div className="bg-white rounded-lg shadow-xl p-8">
            {/* Green checkmark icon at top */}
            <div className="flex justify-center mb-6">
              <CheckCircle2 className="w-16 h-16 text-green-500" />
            </div>

            {/* Heading */}
            <h1 className="text-3xl font-bold text-center text-gray-800 mb-6">
              Booking Confirmed!
            </h1>

            {/* PNR number in large monospace font */}
            <div className="bg-gray-50 rounded-lg p-6 mb-6 text-center">
              <p className="text-sm text-gray-600 mb-2">Your PNR</p>
              <p className="text-4xl font-mono font-bold text-indigo-600">
                {bookingResult.pnr}
              </p>
            </div>

            {/* Status badge */}
            <div className="flex justify-center mb-6">
              <StatusBadge status={bookingResult.status} />
            </div>

            {/* Booking details grid */}
            <div className="grid grid-cols-2 gap-4 mb-6 bg-gray-50 rounded-lg p-6">
              {/* Passenger name and age */}
              <div>
                <p className="text-sm text-gray-600">Passenger</p>
                <p className="text-lg font-semibold text-gray-800">
                  {bookingResult.name}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Age</p>
                <p className="text-lg font-semibold text-gray-800">
                  {bookingResult.age} years
                </p>
              </div>

              {/* Gender and preference */}
              <div>
                <p className="text-sm text-gray-600">Gender</p>
                <p className="text-lg font-semibold text-gray-800">
                  {formatGender(bookingResult.gender)}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Preference</p>
                <p className="text-lg font-semibold text-gray-800">
                  {bookingResult.preference}
                </p>
              </div>

              {/* Berth information */}
              <div className="col-span-2">
                <p className="text-sm text-gray-600">Berth Assignment</p>
                <p className="text-lg font-semibold text-indigo-600">
                  {formatBerthInfo({
                    status: bookingResult.status,
                    berthNumber: bookingResult.berthNumber,
                    berthType: bookingResult.berthType,
                    racSlot: bookingResult.racSlot,
                    wlPosition: bookingResult.wlPosition,
                  })}
                </p>
              </div>
            </div>

            {/* Status-specific notes */}
            {bookingResult.status === 'WAITLIST' && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <p className="text-blue-800">
                  ℹ️ You will be automatically promoted when a passenger cancels.
                </p>
              </div>
            )}

            {bookingResult.status === 'RAC' && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
                <p className="text-amber-800">
                  ℹ️ You share a side-lower berth. You'll get a full berth if a passenger
                  cancels.
                </p>
              </div>
            )}

            {/* Promotions section (if any) */}
            {bookingResult.promotions && bookingResult.promotions.length > 0 && (
              <details className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6 cursor-pointer">
                <summary className="font-semibold text-green-800">
                  🎯 Promotion Chain Triggered ({bookingResult.promotions.length} changes)
                </summary>
                <div className="mt-3 space-y-2">
                  {bookingResult.promotions.map((promo, idx) => (
                    <p key={idx} className="text-sm text-green-700">
                      • PNR {promo.pnr}: {promo.fromStatus} → {promo.toStatus}
                      {promo.berthInfo && ` (${promo.berthInfo})`}
                    </p>
                  ))}
                </div>
              </details>
            )}

            {/* Book Another Ticket button */}
            <button
              onClick={handleBookAnother}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition duration-200"
            >
              Book Another Ticket
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ===== RENDER BOOKING FORM =====

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Page heading */}
        <h1 className="text-4xl font-bold text-gray-800 mb-2">Book Your Ticket</h1>
        <p className="text-gray-600 mb-8">Fill in your details to reserve your seat</p>

        {/* Two-column grid: form on left, info on right */}
        {/* On mobile: single column. On desktop (lg): two columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* ===== FORM SECTION (left, 2 columns) ===== */}
          <div className="lg:col-span-2">
            <form
              onSubmit={handleSubmit}
              className="bg-white rounded-lg shadow-lg p-8 space-y-6"
            >
              {/* General error message (validation or API errors) */}
              {error && <ErrorMessage message={error} />}

              {/* Loading spinner overlay */}
              {loading && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 rounded">
                  <LoadingSpinner size="lg" message="Processing your booking..." />
                </div>
              )}

              {/* ===== PASSENGER NAME FIELD ===== */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Passenger Name <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Enter full name"
                  disabled={loading}
                  className={`w-full px-4 py-3 border-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition ${
                    validationErrors.name
                      ? 'border-red-500 bg-red-50'
                      : 'border-gray-300 bg-white'
                  } disabled:bg-gray-100 disabled:cursor-not-allowed`}
                />
                {/* Inline error message in red */}
                {validationErrors.name && (
                  <p className="text-red-600 text-sm mt-1">{validationErrors.name}</p>
                )}
              </div>

              {/* ===== AGE FIELD ===== */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Age <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  name="age"
                  value={formData.age}
                  onChange={handleInputChange}
                  placeholder="Enter age"
                  min="1"
                  max="120"
                  disabled={loading}
                  className={`w-full px-4 py-3 border-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition ${
                    validationErrors.age
                      ? 'border-red-500 bg-red-50'
                      : 'border-gray-300 bg-white'
                  } disabled:bg-gray-100 disabled:cursor-not-allowed`}
                />
                {/* Inline error message in red */}
                {validationErrors.age && (
                  <p className="text-red-600 text-sm mt-1">{validationErrors.age}</p>
                )}
              </div>

              {/* ===== GENDER SELECTION (Toggle cards) ===== */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Gender <span className="text-red-600">*</span>
                </label>
                {/* Two toggle cards for Male and Female */}
                <div className="grid grid-cols-2 gap-4">
                  {/* Male button */}
                  <button
                    type="button"
                    onClick={() => handleGenderChange('M')}
                    disabled={loading}
                    className={`py-3 px-4 rounded-lg font-semibold transition border-2 ${
                      formData.gender === 'M'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    👨 Male (M)
                  </button>

                  {/* Female button */}
                  <button
                    type="button"
                    onClick={() => handleGenderChange('F')}
                    disabled={loading}
                    className={`py-3 px-4 rounded-lg font-semibold transition border-2 ${
                      formData.gender === 'F'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    👩 Female (F)
                  </button>
                </div>
                {/* Inline error message in red */}
                {validationErrors.gender && (
                  <p className="text-red-600 text-sm mt-2">{validationErrors.gender}</p>
                )}
              </div>

              {/* ===== SEAT PREFERENCE SELECTION (3 cards) ===== */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Seat Preference <span className="text-red-600">*</span>
                </label>

                {/* Three preference cards in grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                  {/* LOWER berth card */}
                  <button
                    type="button"
                    onClick={() => handlePreferenceChange('LOWER')}
                    disabled={loading}
                    className={`p-4 rounded-lg border-2 transition text-left ${
                      formData.preference === 'LOWER'
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-300 bg-white hover:border-blue-400'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    <p className="font-semibold text-gray-800">🛏️ Lower Berth</p>
                    <p className="text-sm text-gray-600">Easy access, ideal for seniors</p>
                  </button>

                  {/* MIDDLE berth card */}
                  <button
                    type="button"
                    onClick={() => handlePreferenceChange('MIDDLE')}
                    disabled={loading}
                    className={`p-4 rounded-lg border-2 transition text-left ${
                      formData.preference === 'MIDDLE'
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-300 bg-white hover:border-blue-400'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    <p className="font-semibold text-gray-800">🛏️ Middle Berth</p>
                    <p className="text-sm text-gray-600">Standard berth</p>
                  </button>

                  {/* UPPER berth card */}
                  <button
                    type="button"
                    onClick={() => handlePreferenceChange('UPPER')}
                    disabled={loading}
                    className={`p-4 rounded-lg border-2 transition text-left ${
                      formData.preference === 'UPPER'
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-300 bg-white hover:border-blue-400'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    <p className="font-semibold text-gray-800">🛏️ Upper Berth</p>
                    <p className="text-sm text-gray-600">More privacy, extra storage</p>
                  </button>
                </div>

                {/* Inline error message in red */}
                {validationErrors.preference && (
                  <p className="text-red-600 text-sm">{validationErrors.preference}</p>
                )}

                {/* Tip for senior/female passengers (shown conditionally) */}
                {shouldShowLowerBerthTip && (
                  <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <p className="text-blue-800 text-sm">
                      💡 Lower berth will be prioritised for you based on your profile
                    </p>
                  </div>
                )}
              </div>

              {/* ===== SUBMIT BUTTON ===== */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold py-3 px-6 rounded-lg transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
              >
                {loading ? 'Processing...' : '🎫 Book Ticket'}
              </button>
            </form>
          </div>

          {/* ===== INFO SECTION (right, 1 column) ===== */}
          <div className="lg:col-span-1">
            {/* Info card */}
            <div className="bg-white rounded-lg shadow-lg p-6 space-y-6 sticky top-24">
              {/* Important info box */}
              <div className="bg-indigo-50 border-l-4 border-indigo-600 p-4 rounded">
                <h3 className="font-bold text-indigo-900 mb-2">✨ How It Works</h3>
                <ul className="space-y-2 text-sm text-indigo-800">
                  <li>✓ Fill in your passenger details</li>
                  <li>✓ Select your preferred berth</li>
                  <li>✓ Submit to reserve your seat</li>
                  <li>✓ Get instant PNR confirmation</li>
                </ul>
              </div>

              {/* Requirements box */}
              <div className="bg-green-50 border-l-4 border-green-600 p-4 rounded">
                <h3 className="font-bold text-green-900 mb-2">📋 Requirements</h3>
                <ul className="space-y-1 text-sm text-green-800">
                  <li>• Name: 2-50 characters</li>
                  <li>• Age: 1-120 years</li>
                  <li>• Gender: Must select</li>
                  <li>• Preference: Must select</li>
                </ul>
              </div>

              {/* Status info box */}
              <div className="bg-purple-50 border-l-4 border-purple-600 p-4 rounded">
                <h3 className="font-bold text-purple-900 mb-2">📊 Booking Status</h3>
                <ul className="space-y-2 text-sm text-purple-800">
                  <li className="flex items-center gap-2">
                    <span className="inline-block w-2 h-2 bg-green-500 rounded-full"></span>
                    CONFIRMED - Berth assigned
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="inline-block w-2 h-2 bg-yellow-500 rounded-full"></span>
                    RAC - Shared berth
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="inline-block w-2 h-2 bg-red-500 rounded-full"></span>
                    WAITLIST - Pending confirmation
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
