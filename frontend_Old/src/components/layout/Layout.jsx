// Layout wrapper component
// Provides consistent layout structure for all pages
// Renders Navbar at the top, then content area below

import Navbar from './Navbar';

export default function Layout({ children }) {
  // Props explanation:
  // children: a special prop that contains all JSX elements passed between opening and closing tags
  // Example usage: <Layout><HomePage /></Layout>
  // In this case, <HomePage /> becomes the children prop
  // This pattern allows Layout to wrap any page content while keeping Navbar consistent

  return (
    // Fragment: invisible wrapper (doesn't add extra DOM nodes)
    <>
      {/* Navbar: sticky header with navigation and availability counter */}
      {/* Appears at the top of every page */}
      <Navbar />

      {/* Main content area */}
      {/* min-h-screen: ensures content takes at least full viewport height */}
      {/* pt-8: top padding (space below navbar) */}
      {/* px-6: horizontal padding */}
      {/* pb-12: bottom padding (space at bottom) */}
      {/* bg-gray-50: light gray background for the page */}
      <main className="min-h-screen pt-8 px-6 pb-12 bg-gray-50">
        {/* Container with max width for better readability on large screens */}
        {/* max-w-7xl: limits width on desktop */}
        {/* mx-auto: centers the container */}
        <div className="max-w-7xl mx-auto">
          {/* Render all child components passed to Layout */}
          {/* This could be BookTicket, PNRStatus, TrainChart, BookingHistory, etc. */}
          {children}
        </div>
      </main>
    </>
  );
}
