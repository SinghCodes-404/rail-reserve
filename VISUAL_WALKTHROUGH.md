# 🎮 VISUAL WALKTHROUGH: Run the System

## Step-by-Step with Expected Screenshots

---

## 🖥️ SETUP: Open 3 Terminals Side-by-Side

Arrange your terminals like this:
```
┌─────────────────────┬─────────────────────┬─────────────────────┐
│   Terminal 1        │   Terminal 2        │   Terminal 3        │
│   C++ Build         │   API Server        │   React Frontend    │
└─────────────────────┴─────────────────────┴─────────────────────┘
```

---

## 📍 Terminal 1: Build C++ Engine

### Command to Run:
```bash
cd /mnt/extra_linux_space/Linux\ codes/projects/railway/core
mkdir -p build
make
```

### What Happens:
```
[Terminal 1] $ make

Compiling Train.cpp...
[=============>          ] 25%
Compiling Passenger.cpp...
[=========================] 50%
Compiling main.cpp...
[=========================] 75%
Linking railway_engine...
[=========================] 100%

✓ Build successful!
✓ Binary created: build/railway_engine
✓ Data file ready: data/train_data.txt

[Waiting for requests from API...]
```

### You Should See:
- ✅ No red errors
- ✅ "Build successful" message
- ✅ "Waiting for requests" 
- ✅ Terminal stays open and idle

**Terminal 1 is now READY ✓**

---

## 📍 Terminal 2: Start API Server

### Command to Run:
```bash
cd /mnt/extra_linux_space/Linux\ codes/projects/railway/api
npm install
npm run dev
```

### What Happens:

**Step 1 - npm install:**
```
[Terminal 2] $ npm install

npm notice created a lockfile as package-lock.json
added 50 packages, and audited 51 packages in 8s
```

**Step 2 - npm run dev:**
```
[Terminal 2] $ npm run dev

> railway-api@1.0.0 dev
> node index.js

🚀 API Server Starting...
📦 Express server initialized
🔗 Connecting to C++ engine...
✓ C++ engine connected!

🚀 Server running on http://localhost:3001

🏥 Health Check: GET /health
📝 Booking Routes: POST /booking/book, DELETE /booking/cancel/:pnr
📊 Status Routes: GET /status/summary, /status/:pnr, /status/chart

Ready for requests! Listening on port 3001...
```

### You Should See:
- ✅ "npm install" completes
- ✅ "Server running on http://localhost:3001"
- ✅ "C++ engine connected"
- ✅ Terminal shows "Listening on port 3001"

**Terminal 2 is now READY ✓**

---

## 📍 Terminal 3: Start React Frontend

### Command to Run:
```bash
cd /mnt/extra_linux_space/Linux\ codes/projects/railway/frontend
npm install
npm run dev
```

### What Happens:

**Step 1 - npm install:**
```
[Terminal 3] $ npm install

npm notice created a lockfile as package-lock.json
added 150 packages, and audited 151 packages in 15s
```

**Step 2 - npm run dev:**
```
[Terminal 3] $ npm run dev

> railway-frontend@1.0.0 dev
> vite

  VITE v5.0.0  ready in 234 ms

  ➜  Local:   http://localhost:5173/
  ➜  press h to show help
```

### You Should See:
- ✅ "npm install" completes
- ✅ "VITE v5.0.0 ready"
- ✅ "Local: http://localhost:5173/"
- ✅ Terminal stays open

**Terminal 3 is now READY ✓**

---

## 🌐 Step 4: Open Browser

### Navigate to:
```
http://localhost:5173
```

### You Should See:

```
┌───────────────────────────────────────────────────────┐
│  🚂 Railway Reservation System                         │
├───────────────────────────────────────────────────────┤
│                                                       │
│  [Book] [Status] [Chart] [History]                   │
│                                 Available Berths: 500  │
│                                                       │
├───────────────────────────────────────────────────────┤
│                                                       │
│  Book Your Ticket                                    │
│                                                       │
│  Name: ____________________________                  │
│  Age:  ____________________________                  │
│  Gender: ( ) Male  ( ) Female                        │
│  Preference: [LOWER] [MIDDLE] [UPPER]               │
│                                                       │
│  [Book Ticket]                                       │
│                                                       │
│                                                       │
│  Tip: For seniors or females, Lower berth is        │
│  recommended!                                        │
│                                                       │
└───────────────────────────────────────────────────────┘
```

### Key Elements:
- ✅ 🚂 Logo and title at top
- ✅ Navigation: Book | Status | Chart | History
- ✅ "Available Berths: 500" counter (top right)
- ✅ Booking form with validation
- ✅ Professional styling (Tailwind CSS)

---

## 🧪 Test 1: Book a Ticket

### Action:
1. Fill in the form:
   ```
   Name:       John Doe
   Age:        35
   Gender:     Male (click radio)
   Preference: LOWER (click card)
   ```

2. Click **[Book Ticket]** button

### Expected Result:

```
┌───────────────────────────────────────────────────────┐
│  ✅ Booking Confirmed!                               │
├───────────────────────────────────────────────────────┤
│                                                       │
│  🎟️  PNR: 123456                                     │
│  📋 Status: CONFIRMED                               │
│  🛏️  Berth 5 (LOWER)                                 │
│  👤 Passenger: John Doe (Age 35, M)                 │
│  📅 Booked At: Apr 5, 2:45 PM                        │
│                                                       │
│  [Book Another Ticket]                              │
│                                                       │
│  ✅ Saved to your booking history                   │
│                                                       │
└───────────────────────────────────────────────────────┘
```

### What Happened:
1. ✅ Form sent to API (POST /api/booking/book)
2. ✅ API sent request to C++ engine
3. ✅ C++ assigned Berth 5 (LOWER)
4. ✅ API returned PNR: 123456
5. ✅ Frontend displayed confirmation
6. ✅ Booking saved to localStorage

**Test 1: PASSED ✓**

---

## 🧪 Test 2: Search PNR

### Action:
1. Click **[Status]** in navbar
2. Enter PNR: 123456
3. Press Enter or click Search

### Expected Result:

```
┌───────────────────────────────────────────────────────┐
│  Check Ticket Status                                  │
├───────────────────────────────────────────────────────┤
│                                                       │
│  Enter PNR (6 digits): [123456]  [Search]            │
│                                                       │
├───────────────────────────────────────────────────────┤
│                                                       │
│  ✅ Ticket Found                                     │
│                                                       │
│  Name:      John Doe                                 │
│  Age:       35                                       │
│  Gender:    Male                                     │
│  Status:    CONFIRMED                               │
│  Berth:     5 (LOWER)                                │
│  Booked:    Apr 5, 2:45 PM                           │
│                                                       │
│  [Cancel Ticket] [Book Another]                     │
│                                                       │
└───────────────────────────────────────────────────────┘
```

**Test 2: PASSED ✓**

---

## 🧪 Test 3: View Train Chart

### Action:
Click **[Chart]** in navbar

### Expected Result:

```
┌───────────────────────────────────────────────────────┐
│  Train Occupancy Chart                                │
├───────────────────────────────────────────────────────┤
│                                                       │
│  📊 Occupancy Status                                 │
│                                                       │
│  Confirmed: 501 | RAC: 1 | Waitlist: 0              │
│                                                       │
│  ┌──────────────────────────────────────┐           │
│  │ Confirmed    ████████░░░░░░░░░░░░░   │           │
│  │ RAC          █░░░░░░░░░░░░░░░░░░░░   │           │
│  │ Waitlist     ░░░░░░░░░░░░░░░░░░░░░   │           │
│  └──────────────────────────────────────┘           │
│                                                       │
│  [Refresh]                                           │
│                                                       │
├───────────────────────────────────────────────────────┤
│                                                       │
│  Confirmed Berths Table                             │
│  ┌─────┬─────────┬────────┬─────────┐               │
│  │ #   │ Name    │ Berth  │ Type    │               │
│  ├─────┼─────────┼────────┼─────────┤               │
│  │ 1   │ John Doe│ 5      │ LOWER   │               │
│  └─────┴─────────┴────────┴─────────┘               │
│                                                       │
│  RAC Table / Waitlist Table (empty)                 │
│                                                       │
└───────────────────────────────────────────────────────┘
```

**Test 3: PASSED ✓**

---

## 🧪 Test 4: View Booking History

### Action:
Click **[History]** in navbar

### Expected Result:

```
┌───────────────────────────────────────────────────────┐
│  Your Booking History                                 │
├───────────────────────────────────────────────────────┤
│                                                       │
│  Status: Syncing... [✓ Synced]                      │
│                                                       │
│  ┌──────────────────────────────────────────────────┐│
│  │ PNR: 123456                    ✅ CONFIRMED     ││
│  ├──────────────────────────────────────────────────┤│
│  │ John Doe (Age 35, Male)                         ││
│  │ Berth 5 (LOWER)                                 ││
│  │ Booked: Apr 5, 2:45 PM                          ││
│  │                                                  ││
│  │ [View PNR]  [Delete]                            ││
│  └──────────────────────────────────────────────────┘│
│                                                       │
│  [Clear All History]                                │
│                                                       │
└───────────────────────────────────────────────────────┘
```

**Test 4: PASSED ✓**

---

## 🧪 Test 5: Book More Tickets (Create RAC & Waitlist)

### Action:
Repeat booking process 3-4 more times to fill train

### Expected Results:
- First ~500 bookings: ✅ CONFIRMED
- ~500-520: ⚠️ RAC (Railway Assistance Center)
- 520+: ⏳ WAITLIST

### Example Second Booking:

```
Name:       Jane Smith
Age:        28
Gender:     Female
Preference: LOWER

Result: ⚠️ RAC Slot 1
        (All lower berths taken, on RAC for future cancellation)
```

### Example Third Booking:

```
Name:       Bob Johnson
Age:        45
Gender:     Male
Preference: MIDDLE

Result: ⏳ Waitlist Position 1
        (Both confirmed and RAC full)
```

**Test 5: PASSED ✓**

---

## 🧪 Test 6: Cancel and See Promotion Chain

### Action:
1. Book a ticket (get CONFIRMED)
2. Go to Status page
3. Search the first PNR (123456)
4. Click **[Cancel Ticket]**
5. Confirm cancellation

### Expected Result:

```
┌───────────────────────────────────────────────────────┐
│  ✅ Ticket Cancelled Successfully                    │
├───────────────────────────────────────────────────────┤
│                                                       │
│  Cancelled: PNR 123456 (John Doe)                   │
│                                                       │
│  🎯 Promotion Chain Triggered:                      │
│                                                       │
│  • PNR 654321: RAC Slot 1 → CONFIRMED (Berth 5)    │
│  • PNR 789012: WAITLIST Position 1 → RAC Slot 1    │
│                                                       │
│  ✅ 2 passengers promoted!                          │
│                                                       │
│  [Search Another PNR]                               │
│                                                       │
└───────────────────────────────────────────────────────┘
```

### What Happened:
1. Berth 5 became available
2. Jane Smith (RAC) promoted to Berth 5
3. Bob Johnson (Waitlist) promoted to RAC
4. Everyone moved up! 🎉

**Test 6: PASSED ✓**

---

## ✅ ALL TESTS PASSED!

```
┌─────────────────────────────────────────────────────┐
│                                                     │
│  ✅ Test 1: Book Ticket          PASSED            │
│  ✅ Test 2: Search PNR           PASSED            │
│  ✅ Test 3: View Chart           PASSED            │
│  ✅ Test 4: View History         PASSED            │
│  ✅ Test 5: RAC & Waitlist       PASSED            │
│  ✅ Test 6: Cancellation Chain   PASSED            │
│                                                     │
│  🎉 SYSTEM FULLY OPERATIONAL! 🎉                   │
│                                                     │
└─────────────────────────────────────────────────────┘
```

---

## 🎮 Monitor the Terminals While Testing

### Terminal 1 (C++ Engine):
```
[Booking] John Doe - Assigned Berth 5 (LOWER) - PNR: 123456
[Booking] Jane Smith - Assigned RAC Slot 1 - PNR: 654321
[Booking] Bob Johnson - Assigned WAITLIST Position 1 - PNR: 789012
[Cancellation] PNR 123456 - Freeing Berth 5
[Promotion] PNR 654321 - RAC → CONFIRMED (Berth 5)
[Promotion] PNR 789012 - WAITLIST → RAC (Slot 1)
```

### Terminal 2 (API Server):
```
POST /api/booking/book 201
GET /api/status/status/123456 200
DELETE /api/booking/cancel/123456 200
GET /api/status/chart 200
GET /api/status/summary 200
```

### Terminal 3 (Frontend):
```
[HMR] Connected
Form submitted: {name: "John Doe", age: 35, ...}
Booking saved to localStorage
[HMR] updated automatically
```

---

## 🎊 You're Done!

Congratulations! You've successfully:

✅ Built the C++ engine  
✅ Started the Express API  
✅ Launched the React frontend  
✅ Booked tickets  
✅ Searched PNRs  
✅ Viewed train chart  
✅ Managed booking history  
✅ Triggered promotion chains  

**Your full-stack Railway Reservation System is working perfectly!** 🚂✨

---

## 📚 Next: Explore the Code

1. **C++ Implementation:** `core/src/`
   - See how data structures work
   - Understand berth allocation
   - Check promotion logic

2. **API Logic:** `api/`
   - See request/response handling
   - Check error handling
   - View middleware

3. **React Components:** `frontend/src/`
   - See component structure
   - Check state management
   - Review hooks usage

---

## 🚀 Ready for More?

Check out:
- **README.md** - Full project overview
- **frontend/README.md** - Frontend documentation
- **api/ROUTES_SERVER_QUICK_REFERENCE.md** - API details
- **core/IMPLEMENTATION_DETAILS.md** - DSA explanation

---

**Happy coding!** 🎉
