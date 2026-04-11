#!/usr/bin/env node

// ═════════════════════════════════════════════════════════════════════════════
// PHASE 3 API LAYER & HOOKS - QUICK REFERENCE GUIDE
// ═════════════════════════════════════════════════════════════════════════════

// QUICK IMPORT GUIDE
// ═════════════════════════════════════════════════════════════════════════════

// API Functions
import { bookTicket, cancelTicket } from '@/api/bookingApi';
import { getSummary, getPNRStatus, getChart } from '@/api/statusApi';

// Custom Hooks
import { useAvailability } from '@/hooks/useAvailability';
import { useBookingHistory } from '@/hooks/useBookingHistory';

// Formatters
import {
  formatBerthInfo,
  formatGender,
  formatStatus,
  getStatusColor
} from '@/utils/formatters';


// ═════════════════════════════════════════════════════════════════════════════
// BOOKING API EXAMPLES
// ═════════════════════════════════════════════════════════════════════════════

// Book a new ticket
const bookNewTicket = async () => {
  try {
    const result = await bookTicket({
      name: 'John Doe',
      age: 28,
      gender: 'M',
      preference: 'LOWER'
    });
    
    console.log('PNR:', result.pnr);              // "234567"
    console.log('Status:', result.status);        // "CONFIRMED", "RAC", or "WAITLIST"
    console.log('Berth:', result.berthNumber);    // 5 (if CONFIRMED)
  } catch (error) {
    console.error('Booking failed:', error.message);
  }
};

// Cancel a ticket
const cancelExistingTicket = async () => {
  try {
    const result = await cancelTicket('234567');
    console.log('Message:', result.message);      // "Booking cancelled"
    console.log('Promotions:', result.promotions); // ["5% off next booking"]
  } catch (error) {
    console.error('Cancellation failed:', error.message);
  }
};


// ═════════════════════════════════════════════════════════════════════════════
// STATUS API EXAMPLES
// ═════════════════════════════════════════════════════════════════════════════

// Get availability summary
const checkAvailability = async () => {
  try {
    const summary = await getSummary();
    console.log('Available berths:', summary.availableBerths);  // 15 (out of 40)
    console.log('RAC occupied:', summary.racOccupied);          // 12 (out of 18)
    console.log('Waitlist occupied:', summary.wlOccupied);      // 8 (out of 10)
  } catch (error) {
    console.error('Failed to fetch summary:', error.message);
  }
};

// Check PNR status
const checkPNRStatus = async () => {
  try {
    const result = await getPNRStatus('234567');
    const p = result.passenger;
    
    console.log('Name:', p.name);              // "John Doe"
    console.log('Status:', p.status);          // "CONFIRMED"
    console.log('Berth:', p.berthNumber);      // 5
    console.log('Type:', p.berthType);         // "LOWER"
  } catch (error) {
    if (error.status === 404) {
      console.error('PNR not found');
    } else {
      console.error('Error:', error.message);
    }
  }
};

// Get train chart
const viewTrainChart = async () => {
  try {
    const chart = await getChart();
    console.log('Confirmed:', chart.confirmed.length);  // 40
    console.log('RAC:', chart.rac.length);              // 18
    console.log('Waitlist:', chart.waitlist.length);    // 10
    console.log('Generated at:', chart.generatedAt);    // ISO timestamp
  } catch (error) {
    console.error('Failed to fetch chart:', error.message);
  }
};


// ═════════════════════════════════════════════════════════════════════════════
// CUSTOM HOOKS - USAGE PATTERNS
// ═════════════════════════════════════════════════════════════════════════════

// useAvailability - Live availability counter
function NavbarExample() {
  const { data, loading, error, refetch } = useAvailability();
  
  return (
    <div>
      {loading && <p>⏳ Updating availability...</p>}
      {error && <p>⚠️ {error}</p>}
      {!loading && !error && (
        <div>
          <p>Available: {data.availableBerths}</p>
          <p>RAC: {data.racOccupied}/{data.racTotal}</p>
          <p>WL: {data.wlOccupied}/{data.wlTotal}</p>
          <button onClick={refetch}>🔄 Refresh</button>
        </div>
      )}
    </div>
  );
}

// useBookingHistory - Manage saved bookings
function BookingHistoryExample() {
  const { history, addBooking, removeBooking, clearHistory } = useBookingHistory();
  
  // After successful booking, add to history
  const handleBookingSuccess = async (formData) => {
    try {
      const result = await bookTicket(formData);
      addBooking({
        pnr: result.pnr,
        name: formData.name,
        age: formData.age,
        gender: formData.gender,
        preference: formData.preference,
        status: result.status,
        berthNumber: result.berthNumber,
        berthType: result.berthType
      });
    } catch (error) {
      console.error('Booking failed:', error.message);
    }
  };
  
  // Display history
  return (
    <div>
      <h2>My Bookings</h2>
      {history.length === 0 ? (
        <p>No bookings yet</p>
      ) : (
        <ul>
          {history.map(booking => (
            <li key={booking.pnr}>
              {booking.pnr} - {booking.name} - {booking.status}
              <button onClick={() => removeBooking(booking.pnr)}>Remove</button>
            </li>
          ))}
        </ul>
      )}
      <button onClick={clearHistory}>Clear All</button>
    </div>
  );
}


// ═════════════════════════════════════════════════════════════════════════════
// FORMATTERS - USAGE PATTERNS
// ═════════════════════════════════════════════════════════════════════════════

// Display passenger information
function PassengerDisplayExample() {
  const passenger = {
    name: 'John Doe',
    age: 28,
    gender: 'M',
    status: 'CONFIRMED',
    berthNumber: 5,
    berthType: 'LOWER',
    pnr: '234567'
  };
  
  return (
    <div>
      <p>Name: {passenger.name}</p>
      <p>Gender: {formatGender(passenger.gender)}</p>
      <p>Status: 
        <span className={getStatusColor(passenger.status)}>
          {formatStatus(passenger.status)}
        </span>
      </p>
      <p>Berth: {formatBerthInfo(passenger)}</p>
    </div>
  );
}

// Color coding example
function StatusBadgeExample() {
  const statuses = ['CONFIRMED', 'RAC', 'WAITLIST'];
  
  return (
    <div>
      {statuses.map(status => (
        <span key={status} className={getStatusColor(status)}>
          {formatStatus(status)}
        </span>
      ))}
    </div>
  );
  
  // Output:
  // - "Confirmed" in green box
  // - "RAC" in yellow box
  // - "Waiting List" in red box
}


// ═════════════════════════════════════════════════════════════════════════════
// ERROR HANDLING PATTERNS
// ═════════════════════════════════════════════════════════════════════════════

// API error handling
async function handleAPIErrors() {
  try {
    const result = await bookTicket({
      name: 'A',  // Too short!
      age: 150,   // Too old!
      gender: 'M',
      preference: 'LOWER'
    });
  } catch (error) {
    // Error interceptor provides clean message
    console.error('Validation error:', error.message);
    // "Name must be 2-50 characters"
  }
}

// Hook error handling
function ErrorHandlingExample() {
  const { data, error } = useAvailability();
  
  if (error) {
    return (
      <div className="bg-red-100">
        ⚠️ Failed to load availability: {error}
      </div>
    );
  }
  
  return <div>Available: {data.availableBerths}</div>;
}


// ═════════════════════════════════════════════════════════════════════════════
// COMPLETE BOOKING FLOW EXAMPLE
// ═════════════════════════════════════════════════════════════════════════════

function CompleteBookingFlowExample() {
  const { addBooking } = useBookingHistory();
  const [error, setError] = React.useState(null);
  const [loading, setLoading] = React.useState(false);
  
  const handleSubmit = async (formData) => {
    setLoading(true);
    setError(null);
    
    try {
      // 1. Book the ticket
      const bookingResult = await bookTicket({
        name: formData.name,
        age: formData.age,
        gender: formData.gender,
        preference: formData.preference
      });
      
      // 2. Add to history
      addBooking({
        pnr: bookingResult.pnr,
        name: formData.name,
        age: formData.age,
        gender: formData.gender,
        preference: formData.preference,
        status: bookingResult.status,
        berthNumber: bookingResult.berthNumber,
        berthType: bookingResult.berthType,
        racSlot: bookingResult.racSlot,
        wlPosition: bookingResult.wlPosition
      });
      
      // 3. Show success with formatted data
      alert(
        `Booking successful!\n` +
        `PNR: ${bookingResult.pnr}\n` +
        `Status: ${formatStatus(bookingResult.status)}\n` +
        `${formatBerthInfo(bookingResult)}`
      );
      
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      handleSubmit({
        name: e.target.name.value,
        age: parseInt(e.target.age.value),
        gender: e.target.gender.value,
        preference: e.target.preference.value
      });
    }}>
      {error && <div className="bg-red-100">{error}</div>}
      {loading && <p>⏳ Booking...</p>}
      
      <input name="name" placeholder="Full name" />
      <input name="age" type="number" placeholder="Age" />
      <select name="gender">
        <option value="M">Male</option>
        <option value="F">Female</option>
      </select>
      <select name="preference">
        <option value="LOWER">Lower Berth</option>
        <option value="MIDDLE">Middle Berth</option>
        <option value="UPPER">Upper Berth</option>
      </select>
      
      <button type="submit" disabled={loading}>
        {loading ? 'Booking...' : 'Book Now'}
      </button>
    </form>
  );
}


// ═════════════════════════════════════════════════════════════════════════════
// API RESPONSE EXAMPLES
// ═════════════════════════════════════════════════════════════════════════════

/*
bookTicket() Response:
{
  "success": true,
  "pnr": "234567",
  "status": "CONFIRMED",
  "berthNumber": 5,
  "berthType": "LOWER"
}

cancelTicket() Response:
{
  "success": true,
  "message": "Booking cancelled successfully",
  "promotions": ["5% off next booking", "Priority booking next time"]
}

getSummary() Response:
{
  "availableBerths": 15,
  "racOccupied": 12,
  "racTotal": 18,
  "wlOccupied": 8,
  "wlTotal": 10,
  "totalCapacity": 68,
  "timestamp": "2026-04-05T10:30:00Z"
}

getPNRStatus() Response:
{
  "success": true,
  "passenger": {
    "pnr": "234567",
    "name": "John Doe",
    "age": 28,
    "gender": "M",
    "status": "CONFIRMED",
    "berthNumber": 5,
    "berthType": "LOWER"
  }
}

getChart() Response:
{
  "confirmed": [...40 objects...],
  "rac": [...18 objects...],
  "waitlist": [...10 objects...],
  "generatedAt": "2026-04-05T10:30:00Z"
}
*/

// ═════════════════════════════════════════════════════════════════════════════
// END OF QUICK REFERENCE
// ═════════════════════════════════════════════════════════════════════════════
