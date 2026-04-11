/*
 * ============================================================================
 * FILE: waitlist_manager.cpp
 * DESCRIPTION: Implementation of WaitlistManager (LinearQueue)
 * ============================================================================
 */

#include "../include/waitlist_manager.h"

// ============================================================================
// CONSTRUCTOR: WaitlistManager
// ============================================================================
/*
 * Initializes an empty linear queue with 10 slots.
 * 
 * Setup:
 *   - front = 0 (starting position)
 *   - rear = -1 (special value: rear becomes 0 after first enqueue)
 *   - count = 0 (queue is empty)
 *   - All slots set to nullptr
 * 
 * Why rear = -1?
 *   After first enqueue: rear++ makes rear = 0
 *   This places first passenger at index 0, which is correct.
 * 
 * Time complexity: O(capacity) = O(10) = O(1) constant
 */
WaitlistManager::WaitlistManager() 
    : front(0), rear(-1), count(0) {
    
    // Initialize all slots to nullptr
    for (int i = 0; i < capacity; ++i) {
        queue[i] = nullptr;
    }
    
    std::cerr << "[WaitlistManager] Initialized with 10 WL slots" << std::endl;
}

// ============================================================================
// DESTRUCTOR: ~WaitlistManager
// ============================================================================
/*
 * Cleanup: No dynamic memory allocated, so minimal work needed.
 * 
 * Time complexity: O(1)
 */
WaitlistManager::~WaitlistManager() {
    std::cerr << "[WaitlistManager] Destructor: WL queue cleaned" << std::endl;
}

// ============================================================================
// METHOD: isFull
// ============================================================================
bool WaitlistManager::isFull() const {
    return count == capacity;
}

// ============================================================================
// METHOD: isEmpty
// ============================================================================
bool WaitlistManager::isEmpty() const {
    return count == 0;
}

// ============================================================================
// HELPER METHOD: shiftElementsForward
// ============================================================================
/*
 * Shifts all elements one position forward after dequeue.
 * 
 * This helper is called during dequeue to remove the front element
 * and compact the array.
 * 
 * Algorithm:
 *   for i = 0 to count-2:
 *       queue[i] = queue[i+1]
 *   queue[count-1] = nullptr
 *   rear--
 * 
 * Example with count=3:
 *   Before: [Passenger1] [Passenger2] [Passenger3] [ ] [ ]
 *           front=0      rear=2
 *   
 *   After shift:
 *           [Passenger2] [Passenger3] [ ] [ ] [ ]
 *           front=0      rear=1
 * 
 * Time complexity: O(count)
 * Space complexity: O(1)
 */
void WaitlistManager::shiftElementsForward() {
    // Shift all elements one position forward
    for (int i = 0; i < count - 1; ++i) {
        queue[i] = queue[i + 1];
    }
    
    // Clear the last slot
    queue[count - 1] = nullptr;
    
    // Move rear back
    rear--;
}

// ============================================================================
// METHOD: enqueue
// ============================================================================
/*
 * Adds a passenger to the waiting list.
 * 
 * Algorithm:
 *   1. Check if queue is full
 *   2. Increment rear: rear++
 *   3. Place passenger: queue[rear] = &p
 *   4. Update passenger: status=WAITLIST, wlPosition=count
 *   5. Increment count
 *   6. Return true
 * 
 * Time complexity: O(1) constant
 * Returns: true if enqueued, false if full
 * 
 * WL Position Numbering:
 * ─────────────────────
 * We use count (0-based internally) to set wlPosition.
 * Display to passenger would be "WL/" + (wlPosition + 1) for 1-based numbering.
 */
bool WaitlistManager::enqueue(Passenger& p) {
    // Check if WL is full
    if (isFull()) {
        std::cerr << "[WaitlistManager] ERROR: WL is FULL (10/10)" << std::endl;
        return false;
    }

    // Increment rear to next position
    rear++;

    // Place passenger at rear
    queue[rear] = &p;

    // Update passenger record
    p.status = PassengerStatus::WAITLIST;
    p.wlPosition = count;  // 0-based: display as WL/(count+1)

    // Increment passenger count
    count++;

    std::cout << "[WaitlistManager] Enqueued " << p.name << " to WL Position #"
              << (p.wlPosition + 1) << " (WL: " << count << "/10)" << std::endl;

    return true;
}

// ============================================================================
// METHOD: dequeue
// ============================================================================
/*
 * Removes and returns the front passenger (for promotion to RAC).
 * 
 * Algorithm:
 *   1. Check if queue is empty - return nullptr if so
 *   2. Get passenger: Passenger* p = queue[0]
 *   3. Shift all elements forward
 *   4. Decrement count
 *   5. Update remaining passengers' wlPositions
 *   6. Return p
 * 
 * Complexity Analysis:
 * ──────────────────
 * - Getting front: O(1)
 * - Shifting elements: O(count)
 * - Updating positions: O(count)
 * - Total: O(count)
 * 
 * This is acceptable because count ≤ 10 (small constant).
 * For larger queues, circular queue would be better.
 * 
 * Time complexity: O(count) where count ≤ 10
 * Returns: Pointer to dequeued passenger, or nullptr if empty
 */
Passenger* WaitlistManager::dequeue() {
    // Check if queue is empty
    if (isEmpty()) {
        std::cerr << "[WaitlistManager] ERROR: WL queue is EMPTY" << std::endl;
        return nullptr;
    }

    // Get passenger from front
    Passenger* p = queue[0];

    // Shift all elements forward (compact the array)
    shiftElementsForward();

    // Decrement passenger count
    count--;

    // Update remaining passengers' wlPositions (renumber WL/1, WL/2, ...)
    updateWLPositions();

    std::cerr << "[WaitlistManager] Dequeued " << p->name << " from WL"
              << " (WL: " << count << "/10)" << std::endl;

    return p;
}

// ============================================================================
// METHOD: updateWLPositions
// ============================================================================
/*
 * Renumbers all remaining passengers' WL positions after a dequeue.
 * 
 * Algorithm:
 *   for i = 0 to count-1:
 *       queue[i]->wlPosition = i
 * 
 * Why needed?
 * ──────────
 * When passenger at WL/5 is promoted to RAC, all behind them shift forward:
 *   Before:  WL/1  WL/2  WL/3  WL/4  WL/5  WL/6
 *   After:   WL/1  WL/2  WL/3  WL/4  WL/5   (WL/6 is now WL/5)
 * 
 * This maintains accurate position numbers for customer clarity.
 * 
 * Time complexity: O(count)
 */
void WaitlistManager::updateWLPositions() {
    // Renumber all passengers' positions
    for (int i = 0; i < count; ++i) {
        if (queue[i]) {
            queue[i]->wlPosition = i;
        }
    }
}

// ============================================================================
// METHOD: printWaitlist
// ============================================================================
/*
 * Displays all waiting list passengers with their positions.
 * 
 * Output Format:
 * ──────────────
 * Shows each passenger's position as WL/1, WL/2, ..., WL/count
 * Including PNR and passenger details.
 * 
 * Time complexity: O(count)
 */
void WaitlistManager::printWaitlist() const {
    std::cout << "\n";
    std::cout << "╔════════════════════════════════════════════════════════════╗" << std::endl;
    std::cout << "║                  WAITING LIST (LINEAR QUEUE)               ║" << std::endl;
    std::cout << "╚════════════════════════════════════════════════════════════╝" << std::endl;
    std::cout << std::endl;

    if (isEmpty()) {
        std::cout << "Waiting List is EMPTY" << std::endl;
        std::cout << std::endl;
        return;
    }

    std::cout << "WL Status: " << count << "/" << capacity << " passengers" << std::endl;
    std::cout << std::endl;

    // Iterate through queue from front to rear
    for (int i = 0; i < count; ++i) {
        std::cout << "WL/#" << (i + 1) << " (Position " << (i + 1) << "/"
                  << count << "): ";

        if (queue[i]) {
            std::cout << queue[i]->name << " (PNR: "
                      << queue[i]->pnr << ", Age: " << queue[i]->age << ")";
            
            // Mark first position
            if (i == 0) {
                std::cout << " ← FRONT (next to promote to RAC)";
            }
        }

        std::cout << std::endl;
    }

    std::cout << std::endl;
}

// ============================================================================
// METHOD: removeByPosition
// ============================================================================
/*
 * Removes a passenger at the given 0-based position from the linear queue.
 * Shifts remaining elements forward and renumbers positions.
 *
 * Time complexity: O(count)
 */
bool WaitlistManager::removeByPosition(int position) {
    if (isEmpty()) {
        std::cerr << "[WaitlistManager] ERROR: Cannot remove from empty WL queue" << std::endl;
        return false;
    }

    if (position < 0 || position >= count) {
        std::cerr << "[WaitlistManager] ERROR: Invalid position " << position << std::endl;
        return false;
    }

    std::cerr << "[WaitlistManager] Removing passenger at WL Position #"
              << (position + 1) << std::endl;

    // Shift elements after position forward by one
    for (int i = position; i < count - 1; ++i) {
        queue[i] = queue[i + 1];
    }

    // Clear the last slot
    queue[count - 1] = nullptr;

    // Decrement count and rear
    count--;
    rear--;

    // Renumber remaining passengers
    updateWLPositions();

    std::cerr << "[WaitlistManager] Removed. WL now: " << count << "/10" << std::endl;
    return true;
}

// ============================================================================
// METHOD: getCount
// ============================================================================
int WaitlistManager::getCount() const {
    return count;
}

// ============================================================================
// METHOD: getCapacity
// ============================================================================
int WaitlistManager::getCapacity() const {
    return capacity;
}

// ============================================================================
// METHOD: getPassengers
// ============================================================================
Passenger** WaitlistManager::getPassengers() const {
    return const_cast<Passenger**>(queue);
}

// ============================================================================
// METHOD: getPassengerByIndex
// ============================================================================
Passenger* WaitlistManager::getPassengerByIndex(int index) const {
    if (index < 0 || index >= capacity) {
        return nullptr;
    }
    return queue[index];
}

