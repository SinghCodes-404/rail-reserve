// TrainChart.jsx - Complete train passenger chart
// Shows confirmed berths, RAC, and waiting list in three sections
// Includes occupancy bar chart and responsive tables

import { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { getChart } from '../api/statusApi';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import ErrorMessage from '../components/ui/ErrorMessage';
import { formatGender } from '../utils/formatters';

export default function TrainChart() {
  // ===== STATE MANAGEMENT =====

  // chartData: Complete train chart from API
  // Structure: { confirmed: [...], rac: [...], waitlist: [...], generatedAt }
  // null until API response received
  const [chartData, setChartData] = useState(null);

  // loading: Boolean flag. Set to true during API call.
  // Used to show spinner and disable refresh button
  const [loading, setLoading] = useState(false);

  // error: String containing error message from API
  // Set if chart fetch fails
  const [error, setError] = useState(null);

  // ===== EFFECTS =====

  /**
   * Fetch chart data on component mount
   * Called automatically when page loads
   */
  useEffect(() => {
    fetchChartData();
  }, []);

  // ===== EVENT HANDLERS =====

  /**
   * Fetch chart data from API
   * Called on mount and when user clicks refresh button
   */
  const fetchChartData = async () => {
    setLoading(true);
    setError(null);

    try {
      // Call API to fetch train chart
      const result = await getChart();

      // Set chart data
      setChartData(result);
    } catch (err) {
      // Set error message
      setError(err.message || 'Failed to fetch train chart');
    } finally {
      // Always clear loading state
      setLoading(false);
    }
  };

  /**
   * Format timestamp to readable datetime
   * Input: ISO string, Output: "Apr 5, 2:45 PM"
   */
  const formatDateTime = (isoString) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  /**
   * Get color for berth type badge
   */
  const getBerthTypeColor = (berthType) => {
    const colorMap = {
      LOWER: 'bg-blue-100 text-blue-800',     // Lower: blue
      MIDDLE: 'bg-purple-100 text-purple-800', // Middle: purple
      UPPER: 'bg-orange-100 text-orange-800',  // Upper: orange
      SIDE_LOWER: 'bg-teal-100 text-teal-800', // Side lower: teal
    };
    return colorMap[berthType] || 'bg-gray-100 text-gray-800';
  };

  // ===== RENDER: EMPTY STATE =====

  if (chartData && chartData.confirmed.length === 0 && chartData.rac.length === 0 && chartData.waitlist.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-8 px-4">
        <div className="max-w-6xl mx-auto">
          {/* Page header */}
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Train Passenger Chart</h1>
          <p className="text-gray-600 mb-8">Complete occupancy status</p>

          {/* Empty state */}
          <div className="bg-white rounded-lg shadow-lg p-12 text-center">
            <p className="text-2xl text-gray-800 mb-4">🚂 No passengers booked yet</p>
            <p className="text-gray-600">Be the first to book your seat!</p>
          </div>
        </div>
      </div>
    );
  }

  // ===== RENDER MAIN PAGE =====

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Page header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Train Passenger Chart</h1>
          <p className="text-gray-600 mb-4">Complete occupancy status</p>

          {/* Refresh button and timestamp */}
          <div className="flex items-center justify-between mb-6 bg-white rounded-lg p-4 shadow">
            <button
              onClick={fetchChartData}
              disabled={loading}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              {loading ? 'Refreshing...' : 'Refresh Chart'}
            </button>

            {/* Timestamp */}
            {chartData && chartData.generatedAt && (
              <p className="text-sm text-gray-500">
                Chart generated at {formatDateTime(chartData.generatedAt)}
              </p>
            )}
          </div>
        </div>

        {/* Error message (if any) */}
        {error && <ErrorMessage message={error} onRetry={fetchChartData} />}

        {/* Loading spinner */}
        {loading && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 rounded">
            <LoadingSpinner size="lg" message="Fetching train chart..." />
          </div>
        )}

        {/* Chart data sections (only show if data loaded) */}
        {chartData && (
          <div className="space-y-8">
            {/* ===== OCCUPANCY BAR CHART ===== */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4">Coach Occupancy</h2>

              {/* Calculate occupancy stats */}
              {(() => {
                const confirmedCount = chartData.confirmed.filter((b) => b.name).length;
                const racCount = chartData.rac.filter((r) => r.name).length;
                const waitlistCount = chartData.waitlist.filter((w) => w.name).length;
                const availableCount =
                  chartData.confirmed.filter((b) => !b.name).length +
                  chartData.rac.filter((r) => !r.name).length +
                  chartData.waitlist.filter((w) => !w.name).length;

                const data = [
                  {
                    name: 'Occupancy',
                    Confirmed: confirmedCount,
                    RAC: racCount,
                    Waitlist: waitlistCount,
                    Available: availableCount,
                  },
                ];

                return (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart
                      data={data}
                      margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
                      layout="vertical"
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis type="category" dataKey="name" />
                      <Tooltip />
                      <Legend />

                      {/* Confirmed berths: green */}
                      <Bar dataKey="Confirmed" stackId="a" fill="#10b981" />

                      {/* RAC seats: yellow */}
                      <Bar dataKey="RAC" stackId="a" fill="#f59e0b" />

                      {/* Waitlist: red */}
                      <Bar dataKey="Waitlist" stackId="a" fill="#ef4444" />

                      {/* Available: gray */}
                      <Bar dataKey="Available" stackId="a" fill="#d1d5db" />
                    </BarChart>
                  </ResponsiveContainer>
                );
              })()}

              {/* Occupancy summary */}
              <div className="mt-6 grid grid-cols-4 gap-4">
                <div className="bg-green-50 rounded-lg p-4 text-center">
                  <p className="text-sm text-green-600 font-semibold">Confirmed</p>
                  <p className="text-2xl font-bold text-green-700">
                    {chartData.confirmed.filter((b) => b.name).length}
                  </p>
                </div>
                <div className="bg-yellow-50 rounded-lg p-4 text-center">
                  <p className="text-sm text-yellow-600 font-semibold">RAC</p>
                  <p className="text-2xl font-bold text-yellow-700">
                    {chartData.rac.filter((r) => r.name).length}
                  </p>
                </div>
                <div className="bg-red-50 rounded-lg p-4 text-center">
                  <p className="text-sm text-red-600 font-semibold">Waitlist</p>
                  <p className="text-2xl font-bold text-red-700">
                    {chartData.waitlist.filter((w) => w.name).length}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4 text-center">
                  <p className="text-sm text-gray-600 font-semibold">Available</p>
                  <p className="text-2xl font-bold text-gray-700">
                    {chartData.confirmed.filter((b) => !b.name).length +
                      chartData.rac.filter((r) => !r.name).length +
                      chartData.waitlist.filter((w) => !w.name).length}
                  </p>
                </div>
              </div>
            </div>

            {/* ===== CONFIRMED BERTHS SECTION ===== */}
            <div className="bg-white rounded-lg shadow-lg overflow-hidden">
              {/* Section header with badge */}
              <div className="bg-gradient-to-r from-green-50 to-green-100 p-6 border-b border-green-200">
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl font-bold text-gray-800">Confirmed Passengers</h2>
                  <span className="bg-green-600 text-white font-bold py-1 px-3 rounded-full text-sm">
                    {chartData.confirmed.filter((b) => b.name).length}/{chartData.confirmed.length}
                  </span>
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full">
                  {/* Sticky header */}
                  <thead className="bg-green-100 sticky top-0">
                    <tr>
                      <th className="text-left px-6 py-3 font-semibold text-gray-700">Berth No.</th>
                      <th className="text-left px-6 py-3 font-semibold text-gray-700">Type</th>
                      <th className="text-left px-6 py-3 font-semibold text-gray-700">Passenger Name</th>
                      <th className="text-left px-6 py-3 font-semibold text-gray-700">Age</th>
                      <th className="text-left px-6 py-3 font-semibold text-gray-700">Gender</th>
                      <th className="text-left px-6 py-3 font-semibold text-gray-700">PNR</th>
                    </tr>
                  </thead>

                  {/* Table body */}
                  <tbody className="divide-y divide-gray-200">
                    {chartData.confirmed.map((berth, idx) => (
                      <tr key={idx} className={berth.name ? 'hover:bg-green-50' : 'bg-gray-50'}>
                        {/* Berth number */}
                        <td className="px-6 py-4 font-mono font-semibold text-gray-800">
                          {berth.number || idx + 1}
                        </td>

                        {/* Berth type badge */}
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getBerthTypeColor(berth.berthType)}`}>
                            {berth.berthType || '--'}
                          </span>
                        </td>

                        {/* Passenger name or Available */}
                        <td className={`px-6 py-4 ${berth.name ? 'font-semibold text-gray-800' : 'text-gray-400'}`}>
                          {berth.name || '-- Available --'}
                        </td>

                        {/* Age */}
                        <td className={`px-6 py-4 ${berth.name ? 'text-gray-700' : 'text-gray-400'}`}>
                          {berth.age || '--'}
                        </td>

                        {/* Gender */}
                        <td className={`px-6 py-4 ${berth.name ? 'text-gray-700' : 'text-gray-400'}`}>
                          {berth.gender ? formatGender(berth.gender) : '--'}
                        </td>

                        {/* PNR */}
                        <td className={`px-6 py-4 font-mono ${berth.name ? 'text-indigo-600 font-semibold' : 'text-gray-400'}`}>
                          {berth.pnr || '--'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ===== RAC SECTION ===== */}
            {chartData.rac && chartData.rac.length > 0 && (
              <div className="bg-white rounded-lg shadow-lg overflow-hidden">
                {/* Section header with badge */}
                <div className="bg-gradient-to-r from-yellow-50 to-yellow-100 p-6 border-b border-yellow-200">
                  <div className="flex items-center gap-3">
                    <h2 className="text-2xl font-bold text-gray-800">Railway Assistance Centre (RAC)</h2>
                    <span className="bg-yellow-600 text-white font-bold py-1 px-3 rounded-full text-sm">
                      {chartData.rac.filter((r) => r.name).length}/{chartData.rac.length}
                    </span>
                  </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                  <table className="w-full">
                    {/* Sticky header */}
                    <thead className="bg-yellow-100 sticky top-0">
                      <tr>
                        <th className="text-left px-6 py-3 font-semibold text-gray-700">RAC Slot</th>
                        <th className="text-left px-6 py-3 font-semibold text-gray-700">Passenger Name</th>
                        <th className="text-left px-6 py-3 font-semibold text-gray-700">Age</th>
                        <th className="text-left px-6 py-3 font-semibold text-gray-700">Gender</th>
                        <th className="text-left px-6 py-3 font-semibold text-gray-700">PNR</th>
                      </tr>
                    </thead>

                    {/* Table body */}
                    <tbody className="divide-y divide-gray-200">
                      {chartData.rac.map((slot, idx) => (
                        <tr key={idx} className={slot.name ? 'hover:bg-yellow-50' : 'bg-gray-50'}>
                          {/* RAC slot number */}
                          <td className="px-6 py-4 font-mono font-semibold text-gray-800">
                            {slot.slotNumber || `RAC ${idx + 1}`}
                          </td>

                          {/* Passenger name or Available */}
                          <td className={`px-6 py-4 ${slot.name ? 'font-semibold text-gray-800' : 'text-gray-400'}`}>
                            {slot.name || '-- Available --'}
                          </td>

                          {/* Age */}
                          <td className={`px-6 py-4 ${slot.name ? 'text-gray-700' : 'text-gray-400'}`}>
                            {slot.age || '--'}
                          </td>

                          {/* Gender */}
                          <td className={`px-6 py-4 ${slot.name ? 'text-gray-700' : 'text-gray-400'}`}>
                            {slot.gender ? formatGender(slot.gender) : '--'}
                          </td>

                          {/* PNR */}
                          <td className={`px-6 py-4 font-mono ${slot.name ? 'text-indigo-600 font-semibold' : 'text-gray-400'}`}>
                            {slot.pnr || '--'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ===== WAITING LIST SECTION ===== */}
            {chartData.waitlist && chartData.waitlist.length > 0 && (
              <div className="bg-white rounded-lg shadow-lg overflow-hidden">
                {/* Section header with badge */}
                <div className="bg-gradient-to-r from-red-50 to-red-100 p-6 border-b border-red-200">
                  <div className="flex items-center gap-3">
                    <h2 className="text-2xl font-bold text-gray-800">Waiting List</h2>
                    <span className="bg-red-600 text-white font-bold py-1 px-3 rounded-full text-sm">
                      {chartData.waitlist.filter((w) => w.name).length}/{chartData.waitlist.length}
                    </span>
                  </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                  <table className="w-full">
                    {/* Sticky header */}
                    <thead className="bg-red-100 sticky top-0">
                      <tr>
                        <th className="text-left px-6 py-3 font-semibold text-gray-700">WL Position</th>
                        <th className="text-left px-6 py-3 font-semibold text-gray-700">Passenger Name</th>
                        <th className="text-left px-6 py-3 font-semibold text-gray-700">Age</th>
                        <th className="text-left px-6 py-3 font-semibold text-gray-700">Gender</th>
                        <th className="text-left px-6 py-3 font-semibold text-gray-700">PNR</th>
                      </tr>
                    </thead>

                    {/* Table body */}
                    <tbody className="divide-y divide-gray-200">
                      {chartData.waitlist.map((position, idx) => (
                        <tr key={idx} className={position.name ? 'hover:bg-red-50' : 'bg-gray-50'}>
                          {/* Waitlist position */}
                          <td className="px-6 py-4 font-mono font-semibold text-gray-800">
                            {position.position || `WL ${idx + 1}`}
                          </td>

                          {/* Passenger name or Available */}
                          <td className={`px-6 py-4 ${position.name ? 'font-semibold text-gray-800' : 'text-gray-400'}`}>
                            {position.name || '-- Available --'}
                          </td>

                          {/* Age */}
                          <td className={`px-6 py-4 ${position.name ? 'text-gray-700' : 'text-gray-400'}`}>
                            {position.age || '--'}
                          </td>

                          {/* Gender */}
                          <td className={`px-6 py-4 ${position.name ? 'text-gray-700' : 'text-gray-400'}`}>
                            {position.gender ? formatGender(position.gender) : '--'}
                          </td>

                          {/* PNR */}
                          <td className={`px-6 py-4 font-mono ${position.name ? 'text-indigo-600 font-semibold' : 'text-gray-400'}`}>
                            {position.pnr || '--'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
