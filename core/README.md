# Railway Reservation System - C++ DSA Implementation

A comprehensive railway ticket booking system implementing fundamental data structures and algorithms. Built in C++17 with focus on DSA principles, efficient resource management, and interactive CLI interface.

## System Overview

The system manages three-tier reservation: **Confirmed Berths** (40 seats), **RAC Queue** (18 slots), and **Waitlist** (10 positions) with intelligent passenger priority and automatic promotion chains.

### Key Features
- **Priority Booking**: Senior citizens (age ≥ 60) and female passengers get preference for lower berths
- **Automatic Promotions**: When a confirmed berth is cancelled, RAC passengers are promoted to confirmed, waitlist to RAC
- **Unique PNR Generation**: 6-digit hash-based PNR with collision detection
- **Interactive CLI**: User-friendly menu with real-time booking status, train chart visualization
- **ANSI Color Output**: Color-coded status (Green=Confirmed, Yellow=RAC, Red=Waitlist)

---

## Data Structures & Complexity Analysis

### DSA Complexity Table

| Operation | Data Structure | Time Complexity | Space Complexity | Notes |
|-----------|-----------------|-----------------|------------------|-------|
| **Book to Confirmed** | DoublyLinkedList | O(n) | O(1) | Linear search through 40 berths, O(1) insertion at found node |
| **Book to RAC** | CircularQueue | O(1) | O(1) | Direct enqueue at (rear+1)%18 with modular arithmetic |
| **Book to Waitlist** | LinearQueue | O(1) | O(1) | Direct enqueue at tail (count < 10) |
| **Cancel & Promote** | All 4 structures | O(n+m) | O(1) | Release berth O(n), promote RAC O(1), promote WL O(m), renumber O(m) |
| **PNR Lookup** | HashMap | O(1) avg | O(n) | unordered_map hash table, O(n) worst case collision |
| **Print Train Chart** | DoublyLinkedList | O(n) | O(1) | Traverse all 40 berths with pointer following |

### Implementation Details

#### 1. **Confirmed List (DoublyLinkedList)**
- **Structure**: 40 berths organized as bidirectional nodes
- **Layout**: Lower (1-8, 25-32), Middle (9-16), Upper (17-24), SideLower (33-40)
- **Operations**:
  - `assignBerth()`: Finds first available berth matching passenger preference
  - `releaseBerth()`: Removes node and reconnects pointers (prev->next, next->prev)
  - `printChart()`: Traverses bidirectional list with O(n) pointer following

#### 2. **RAC Manager (CircularQueue)**
- **Structure**: Fixed array of 18 Passenger* with front/rear pointers
- **Mechanism**: Modular arithmetic (rear = (rear+1) % capacity)
- **Operations**:
  - `enqueue()`: O(1) insertion at next available slot with wrapping
  - `dequeue()`: O(1) removal from front with wrap detection
  - `promoteToConfirmed()`: Returns front passenger for promotion

#### 3. **Waitlist Manager (LinearQueue)**
- **Structure**: Fixed array of 10 Passenger* with count and position tracking
- **Feature**: Dynamic position renumbering (position = 1,2,3... after deletions)
- **Operations**:
  - `enqueue()`: O(1) append to end
  - `dequeue()`: O(count) shift remaining elements and renumber positions
  - `updateWLPositions()`: O(count) traversal to reassign positions 1 to count

#### 4. **PNR Registry (HashMap)**
- **Structure**: `unordered_map<string, Passenger*>` for O(1) average lookup
- **PNR Generation**: 6-digit random (100000-999999) with collision retry loop
- **Operations**:
  - `registerPassenger()`: O(1) insertion, loop until unique PNR found
  - `lookup()`: O(1) average, O(n) worst case (hash collision)
  - `remove()`: O(1) average deletion

#### 5. **Booking Engine (Orchestrator)**
- **Role**: Coordinates all 4 data structures with promotion logic
- **Priority Logic**:
  ```
  if (age >= 60 OR gender == 'F'):
    Request LOWER berth preference
  else:
    Use passenger's preference
  ```
- **Cancellation Chain**:
  1. If passenger in CONFIRMED: release berth
  2. If RAC exists: promote to CONFIRMED (auto-assign released berth)
  3. If WAITLIST exists: promote to RAC (enqueue)
  4. Renumber WAITLIST positions

---

## File Structure

```
railway/
├── core/
│   ├── include/
│   │   ├── passenger.h          (Passenger struct, enums)
│   │   ├── berth.h              (Berth representation)
│   │   ├── confirmed_list.h     (DoublyLinkedList interface)
│   │   ├── rac_manager.h        (CircularQueue interface)
│   │   ├── waitlist_manager.h   (LinearQueue interface)
│   │   ├── pnr_registry.h       (HashMap interface)
│   │   └── booking_engine.h     (Orchestrator interface)
│   │
│   ├── src/
│   │   ├── confirmed_list.cpp
│   │   ├── rac_manager.cpp
│   │   ├── waitlist_manager.cpp
│   │   ├── pnr_registry.cpp
│   │   └── booking_engine.cpp
│   │
│   ├── main.cpp                 (Interactive CLI)
│   ├── Makefile
│   ├── README.md                (This file)
│   └── .gitignore
│
├── build/                       (Generated: object files)
└── bin/
    └── railway                  (Generated: executable)
```

---

## Building & Running

### Requirements
- GCC/G++ 9.0+ (C++17 support)
- GNU Make 4.0+
- Linux/Unix environment

### Build Commands

```bash
# Build the project
make all

# Build and run interactively
make run

# Clean build artifacts
make clean

# Show help
make help
```

### Build Configuration
```makefile
CXX = g++
CXXFLAGS = -std=c++17 -Wall -Wextra -O2 -I./include
Output binary: bin/railway
```

---

## Interactive CLI Usage

### Main Menu Options

1. **Book Ticket** - Enter passenger details (name, age, gender, preference)
   - Auto-applies priority logic for seniors/females
   - Attempts confirmation → RAC → waitlist fallback
   - Displays PNR on successful booking

2. **Cancel Ticket** - Enter PNR to cancel
   - Removes passenger from system
   - Triggers automatic promotion chain
   - Updates all dependent lists

3. **Check PNR Status** - Query passenger by PNR
   - Shows status (CONFIRMED/RAC/WAITLIST)
   - Displays berth/slot/position details

4. **Print Train Chart** - Visual berth layout
   - Shows all 40 berths with occupancy
   - Color-coded status display
   - Berth type and passenger details

5. **Availability Summary** - System statistics
   - Confirmed available/total
   - RAC available/total
   - Waitlist available/total

6. **Auto Demo** - Automatic 45-passenger booking
   - Books varied passenger profiles
   - Demonstrates system filling (40 confirmed + 5 RAC)
   - Triggers 3 cancellations showing promotion chain
   - Requires minimal input

0. **Exit** - Graceful shutdown

### Example Session
```
========== Railway Reservation System ==========
Choose an option:
1. Book Ticket
2. Cancel Ticket
3. Check PNR Status
4. Print Train Chart
5. Availability Summary
6. Auto Demo (45 passengers)
0. Exit

Enter choice: 1

=== Book Passenger ===
Enter name: Rajesh Kumar
Enter age: 65
Enter gender (M/F): M
Select berth preference (1=Lower, 2=Middle, 3=Upper, 4=SideLower): 1

✓ Booking Successful!
Berth Type: LOWER
Berth Number: 1
PNR: 459287

===== Train Chart =====
[Your berth layout with color-coded status]
```

---

## Memory Management

### Ownership Model
- **BookingEngine**: Owns all 4 data structure instances
- **ConfirmedList**: Owns DoublyLinkedList Node pointers
- **RACManager**: Owns Passenger* array elements
- **WaitlistManager**: Owns Passenger* array elements  
- **PNRRegistry**: Holds non-owning Passenger* pointers (lookup only)

### Cleanup Strategy
- All data structures implement destructors
- Explicit `delete` for dynamically allocated pointers
- Destructors called when BookingEngine destroyed
- main.cpp handles BookingEngine cleanup with `delete`

---

## Compilation Flags Explained

| Flag | Purpose |
|------|---------|
| `-std=c++17` | Use C++17 standard (auto keyword, smart features) |
| `-Wall` | Enable all common compiler warnings |
| `-Wextra` | Enable extra warnings for code quality |
| `-O2` | Optimization level 2 (balance speed/compile-time) |
| `-I./include` | Include header search path |

---

## Technical Highlights

### Modular Arithmetic in CircularQueue
```cpp
// Enqueue wraps around after reaching capacity
rear = (rear + 1) % capacity;  // Wraps from 17 to 0
```

### DoublyLinkedList Bidirectional Linking
```cpp
// Forward link
newNode->prev = tail;
tail->next = newNode;

// Backward link
newNode->next = head;
head->prev = newNode;
```

### Automatic Position Renumbering
```cpp
// After waitlist dequeue, renumber remaining passengers
void updateWLPositions() {
    for (int i = 0; i < count; i++) {
        queue[i]->wlPosition = i + 1;  // 1-indexed
    }
}
```

---

## Testing & Validation

Run the auto-demo to verify all system features:
```bash
make run
# Select option 6 (Auto Demo)
```

The demo:
- Books 45 passengers with varied profiles
- Shows CONFIRMED (40 berths) and RAC (5 slots) filling
- Cancels 3 berths demonstrating promotion chain
- Renumbers waitlist after RAC promotions
- Validates system integrity

---

## Future Enhancements

- Persistent data storage (JSON/Database)
- Booking modification (change berth preference)
- Revenue analytics
- Train scheduling (multiple trains)
- Seat selection GUI

---

## Author & License

Educational C++ DSA implementation for Railway Reservation System.

**Key Learning Outcomes:**
- DoublyLinkedList pointer manipulation
- CircularQueue modular arithmetic
- LinearQueue dynamic position management
- HashMap collision handling
- Object-oriented design with composition
- Memory management best practices
