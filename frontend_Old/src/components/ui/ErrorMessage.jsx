// Error message component
// Displays error alerts for failed operations
// Props: { message (string), onRetry (optional function) }

import { AlertCircle } from 'lucide-react';

export default function ErrorMessage({ message, onRetry }) {
  return (
    // Container: red-bordered box with light red background
    // border: adds a border
    // border-red-300: red border colour
    // bg-red-50: very light red background
    // rounded-lg: slightly rounded corners
    // p-4: padding inside the box
    // flex: horizontal layout to align icon, text, and button
    // gap-3: spacing between icon and content
    <div className="border border-red-300 bg-red-50 rounded-lg p-4 flex gap-3">
      {/* Error icon from lucide-react package */}
      {/* AlertCircle: a red circle with exclamation mark inside */}
      {/* w-5 h-5: icon size */}
      {/* text-red-600: red colour */}
      {/* flex-shrink-0: prevents icon from shrinking */}
      <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />

      {/* Container for message and button (stacked vertically) */}
      {/* flex-1: takes up remaining space */}
      <div className="flex-1">
        {/* Error message text */}
        {/* text-red-800: dark red text for contrast on light red background */}
        <p className="text-red-800 text-sm">
          {message}
        </p>

        {/* Optional "Try Again" button */}
        {/* Only shown if onRetry function is provided */}
        {onRetry && (
          <button
            // Styling: red text, underlined, small text, no background
            className="text-red-600 hover:text-red-700 underline text-sm mt-2 font-medium"
            // onClick: call the onRetry function when clicked
            onClick={onRetry}
          >
            Try Again
          </button>
        )}
      </div>
    </div>
  );
}
