// Loading spinner component
// Displays an animated spinning circle to indicate data is being loaded
// Props: { size (default "md"), message (optional text below spinner) }

export default function LoadingSpinner({ size = 'md', message }) {
  // Map size prop to Tailwind CSS width and height classes
  // sm: small (w-8 h-8), md: medium (w-12 h-12), lg: large (w-16 h-16)
  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-12 h-12',
    lg: 'w-16 h-16',
  }[size] || 'w-12 h-12';

  return (
    // Container: flex layout, centered both horizontally and vertically
    // justify-center: centers horizontally
    // items-center: centers vertically
    // flex-col: stacks children vertically (spinner above message)
    // gap-4: adds spacing between spinner and message
    <div className="flex justify-center items-center flex-col gap-4">
      {/* Spinning circle using Tailwind's animate-spin utility */}
      {/* border-4: creates the spinner outline */}
      {/* border-gray-200: light gray for the unfilled part */}
      {/* border-t-blue-500: blue for the top of the spinner (the rotating part) */}
      {/* rounded-full: makes it a perfect circle */}
      <div
        className={`${sizeClasses} border-4 border-gray-200 border-t-blue-500 rounded-full animate-spin`}
      />

      {/* Render optional message text below the spinner */}
      {/* Only shown if message prop is provided */}
      {message && (
        <p className="text-gray-600 text-sm">
          {message}
        </p>
      )}
    </div>
  );
}
