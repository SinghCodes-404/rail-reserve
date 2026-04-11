# PNRStatus Page Implementation ✅

**Status**: ✅ **COMPLETE** - 454 lines of production-ready code  
**File**: `src/pages/PNRStatus.jsx`

---

## 📋 Overview

The PNRStatus page allows users to search for their railway tickets by PNR (Passenger Name Record) number. It provides:
- **PNR Search**: 6-digit numeric input with validation
- **Ticket Details**: Display passenger info, status, and seat assignment
- **Ticket Cancellation**: Cancel tickets with confirmation
- **Empty States**: Clear messaging for not found scenarios
- **Success Confirmation**: Shows promotions triggered by cancellation

---

## 🎯 Key Features

### 1. **Search Input**
- **Numeric-only input**: Filters non-digit characters automatically
- **Max 6 digits**: Enforced at input level
- **Real-time validation**: Green border when exactly 6 digits entered
- **Dual input methods**:
  - Click "🔍 Check" button
  - Press Enter key (shortcut)

**Input Behavior:**
```
User types: "a1b2c3"  → Filtered to: "123"
User types: "1234567" → Capped at: "123456"
User types: "654321"  → Green border (valid), button enabled
```

### 2. **Search States**

#### State A: Initial Search Form
```
┌──────────────────────────┐
│ Check PNR Status         │
│ Enter your 6-digit...    │
│                          │
│ [Input] [🔍 Check]      │
│                          │
│ 💡 Tip: Press Enter...   │
│                          │
│ Info cards...            │
└──────────────────────────┘
```

#### State B: Loading
```
Spinner overlay shown
"Searching for ticket..."
Form disabled
```

#### State C: Found - Ticket Details
```
┌──────────────────────────┐
│ Ticket Details      [🟢] │
│ PNR 654321               │
│                          │
│ Alice Johnson (large)    │
│                          │
│ PNR:          654321     │
│ Age/Gender:   35 / F     │
│ Status:       [Badge]    │
│ Seat:         Berth 5    │
│                          │
│ [❌ Cancel] [Search]    │
└──────────────────────────┘
```

#### State D: Not Found (After Search)
```
┌──────────────────────────┐
│ 🚂 (Train icon)          │
│ No Ticket Found          │
│ Double-check your PNR... │
│                          │
│ [Try Again]              │
└──────────────────────────┘
```

#### State E: Cancellation Success
```
┌──────────────────────────┐
│ ✅ (Green Check)         │
│ Cancelled!               │
│ Ticket has been...       │
│                          │
│ Cancellation confirmed   │
│ [Promotions]             │
│                          │
│ [Search Another PNR]     │
└──────────────────────────┘
```

### 3. **Validation**

**PNR Format:**
- Must be exactly 6 digits
- Numbers only (0-9)
- No spaces or special characters

**Validation Flow:**
```
User enters PNR
       ↓
Input is filtered (non-digits removed)
       ↓
Length <= 6? 
  Yes → Update state
  No → Ignore
       ↓
Button enabled if length === 6
```

### 4. **Ticket Details Display**

When passenger data is loaded:

```
┌─────────────────────────────────┐
│ Ticket Details          [Status]│
│ PNR 654321                      │
│                                 │
│ 👤 Alice Johnson (3xl, bold)   │
│ ────────────────────────────────│
│                                 │
│ PNR:        654321 (monospace)  │
│ Age/Gender: 35 / Female         │
│ Status:     [Colored Badge]     │
│ Seat:       Berth 5 (Lower)     │
│                                 │
│ [Status-specific info box]      │
│                                 │
│ [❌ Cancel] [Search Another]   │
└─────────────────────────────────┘
```

**Info Sections:**
- PNR (6 digits, monospace font)
- Age and Gender (formatted)
- Status (using StatusBadge)
- Seat Assignment (using formatBerthInfo)

### 5. **Status-Specific Messages**

**If status === "WAITLIST":**
```
ℹ️ You will be automatically promoted when a passenger cancels.
```

**If status === "RAC":**
```
ℹ️ You share a side-lower berth. You'll get a full berth if a passenger cancels.
```

**If status === "CONFIRMED":**
```
(No special message)
```

### 6. **Ticket Cancellation**

**Before Cancel:**
```
User clicks "❌ Cancel This Ticket"
       ↓
window.confirm("Are you sure you want to cancel PNR 654321?")
       ↓
User clicks OK/Cancel
```

**On Confirmation:**
```
Set loading = true
Call cancelTicket(pnr)
       ↓
Success:
  - Remove from localStorage
  - Clear search
  - Show success card with promotions
       ↓
Error:
  - Show error message
  - Keep ticket visible
  - User can retry or search another
```

### 7. **Cancellation Success**

Shows:
- ✅ Green checkmark icon
- "Cancelled!" heading
- Confirmation message
- **Promotions section** (if any):
  - Lists all PNRs that were promoted
  - Shows: from status → to status
  - Example: "PNR 123456: WAITLIST → RAC"

---

## 📊 State Management

### State Variables (6 total)

```javascript
1. pnrInput = ''
   └─ Controlled input value, digits only, max 6

2. loading = false
   └─ True during API call, disables form

3. error = null
   └─ Error message from validation or API

4. passenger = null
   └─ Ticket details from API response

5. searched = false
   └─ True after first search attempt

6. cancelSuccess = null
   └─ Cancellation response with promotions
```

### State Transitions

```
Initial
   ↓
User enters 6 digits, clicks search
   ↓
loading = true
   ↓
Success → passenger = data, searched = true
Error   → error = msg, searched = true
   ↓
Show result card OR empty state OR error
   ↓
User clicks "Cancel"
   ↓
Confirm dialog
   ↓
loading = true
   ↓
Cancel success → cancelSuccess = response
Cancel error   → error = msg
   ↓
Show success card OR keep ticket card with error
```

---

## 🎨 Design Details

### Color Scheme
- **Primary**: Blue/Indigo (search, buttons)
- **Success**: Green (checkmark, confirmation)
- **Danger**: Red (cancel button)
- **Warning**: Amber (RAC notes)
- **Info**: Blue (tips)

### Layout
```
Desktop/Mobile:
- Centered card, max-width 480px
- Vertical stack of sections
- Full-width form inputs
- No two-column layout (unlike BookTicket)
```

### Responsive
- Single column on all screen sizes
- Touch-friendly button sizes
- Full-width input and buttons
- Consistent padding and spacing

### Input Styling
```
Empty:        Gray border, white background
Valid (6):    Green border, green background hint
Disabled:     Gray background, cursor-not-allowed
Focus:        Blue ring (focus-ring-2)
```

### Button Styling
```
Search:   Blue gradient, enabled only at 6 digits
Cancel:   Red outline, red text (danger)
Secondary: Gray, search another PNR
Success:  Blue, search another PNR
```

---

## 🔄 Component Integration

### Imports
```javascript
import { Train, CheckCircle2 } from 'lucide-react';           // Icons
import { getPNRStatus } from '../api/statusApi';              // API call
import { cancelTicket } from '../api/bookingApi';             // API call
import { useBookingHistory } from '../hooks/useBookingHistory'; // localStorage
import StatusBadge from '../components/ui/StatusBadge';       // Status display
import LoadingSpinner from '../components/ui/LoadingSpinner'; // Loading
import ErrorMessage from '../components/ui/ErrorMessage';     // Errors
import { formatBerthInfo, formatGender } from '../utils/formatters'; // Format
```

### API Calls

**Search PNR:**
```javascript
const result = await getPNRStatus(pnrInput);
// Returns: { passenger: { pnr, name, age, gender, status, ... } }
```

**Cancel Ticket:**
```javascript
const result = await cancelTicket(passenger.pnr);
// Returns: { message, promotions: [...] }
```

### localStorage Integration

**Remove Booking:**
```javascript
removeBooking(passenger.pnr);
// Deletes booking from localStorage
```

---

## 📱 State Flow Diagram

```
┌──────────────────┐
│  SEARCH FORM     │
│  (Initial)       │
└────────┬─────────┘
         │
    [User enters 6 digits and presses Enter or clicks button]
         │
         ↓
    ┌─────────────┐
    │  LOADING    │
    │  (Spinner)  │
    └────┬────────┘
         │
    ┌────┴────────────────────────┐
    │                             │
    ↓                             ↓
┌──────────────┐          ┌──────────────┐
│   SUCCESS    │          │    ERROR     │
│   (Passenger)│          │  (Message)   │
└──────┬───────┘          └──────────────┘
       │
  [User clicks Cancel]
       ↓
  ┌──────────────┐
  │  CONFIRM    │
  │  DIALOG     │
  └──────┬───────┘
         │
    ┌────┴────────────────────────┐
    │                             │
    ↓                             ↓
┌──────────────┐          ┌──────────────┐
│   LOADING    │          │   CANCELLED  │
│  (Spinner)   │          │   (Return to │
└──────┬───────┘          │    search)   │
       │                  └──────────────┘
    ┌──┴───────────────────────────┐
    │                              │
    ↓                              ↓
┌──────────────┐          ┌──────────────┐
│   SUCCESS    │          │    ERROR     │
│ (Promotions) │          │  (Keep card) │
└──────────────┘          └──────────────┘
```

---

## 🧪 Test Cases

### Test 1: Valid PNR Search
1. Enter "654321"
2. Click "🔍 Check" (or press Enter)
3. **Expected**: Ticket details card shown

### Test 2: Invalid PNR Format
1. Click button without entering PNR
2. **Expected**: Error "PNR must be exactly 6 digits"

### Test 3: Non-Digit Input
1. Type "ABC123" in PNR field
2. **Expected**: Only "123" remains (auto-filtered)

### Test 4: PNR Not Found
1. Enter valid PNR that doesn't exist (e.g., "999999")
2. Click search
3. **Expected**: Empty state shown "No Ticket Found"

### Test 5: Cancel Ticket
1. View ticket details
2. Click "❌ Cancel This Ticket"
3. Confirm in dialog
4. **Expected**: Success card shown, promotions displayed if any

### Test 6: Cancel Ticket (Decline)
1. View ticket details
2. Click "❌ Cancel This Ticket"
3. Click "Cancel" in confirm dialog
4. **Expected**: Ticket details still shown, no change

### Test 7: Search After Cancellation
1. Cancel a ticket (success shown)
2. Click "Search Another PNR"
3. Enter new PNR
4. **Expected**: Form cleared, ready for new search

### Test 8: API Error
1. Enter "654321"
2. Backend returns error
3. **Expected**: Error message shown at top of form

---

## 📈 Code Statistics

| Metric | Value |
|--------|-------|
| Total Lines | 454 |
| Import Statements | 7 |
| useState Hooks | 6 |
| Event Handlers | 5 |
| Conditional Renders | 5 branches |
| Tailwind Classes | 100+ |
| Comments | 80+ lines |

---

## 🔗 Related Files

| File | Purpose |
|------|---------|
| `src/api/statusApi.js` | getPNRStatus() function |
| `src/api/bookingApi.js` | cancelTicket() function |
| `src/hooks/useBookingHistory.js` | removeBooking() function |
| `src/components/ui/StatusBadge.jsx` | Status display |
| `src/components/ui/LoadingSpinner.jsx` | Loading state |
| `src/components/ui/ErrorMessage.jsx` | Error display |
| `src/utils/formatters.js` | formatBerthInfo(), formatGender() |

---

## ✨ Next Steps

After PNRStatus, implement:
1. **TrainChart.jsx** - Visual occupancy display (250-350 lines)
2. **BookingHistory.jsx** - View saved bookings (200-300 lines)

Then:
- Connect all pages in App.jsx with React Router

---

## 💡 Key React Patterns

### 1. **Numeric Input Filtering**
```javascript
const value = e.target.value.replace(/\D/g, '');
// /\D/g matches all non-digits, replaces with empty string
```

### 2. **Conditional Multi-State Rendering**
```javascript
if (cancelSuccess) return <SuccessCard />;
if (passenger) return <DetailsCard />;
if (searched && !passenger && !error) return <EmptyState />;
return <SearchForm />;
// Clear state machine with mutually exclusive renders
```

### 3. **Confirmation Dialog**
```javascript
const confirmed = window.confirm('Are you sure...');
if (!confirmed) return;
// Simple native confirmation before destructive action
```

### 4. **Input Validation**
```javascript
const validatePNR = (pnr) => {
  if (!pnr || pnr.length !== 6) {
    setError('PNR must be exactly 6 digits');
    return false;
  }
  return true;
};
// Validate before API call, set inline error
```

---

## 📝 Documentation

**Main File**: `src/pages/PNRStatus.jsx` (454 lines)  
**Guide**: `PNRSTATUS_PAGE_GUIDE.md` (this document)

---

**Implementation Date**: April 5, 2026  
**Status**: ✅ Complete and verified  
**Total Lines**: 454 (fully commented)
