/*
 * ============================================================================
 * FILE: rac_manager.cpp
 * DESCRIPTION: Implementation of RACManager (CircularQueue)
 * ============================================================================
 */

#include "../include/rac_manager.h"

// ============================================================================
// CONSTRUCTOR: RACManager
// ============================================================================
/*
 * Initializes an empty circular queue with 18 slots.
 * 
 * Setup:
 *   - front = 0 (will point to first passenger when enqueued)
 *   - rear = -1 (special value: rear becomes 0 after first enqueue)
 *   - count = 0 (queue is empty)
 *   - All slots set to nullptr
 * 
 * Why rear = -1?
 *   After first enqueue: rear = (rear + 1) % 18 = ((-1) + 1) % 18 = 0
 *   This places first passenger at index 0, which is correct.
 * 
 *   Why not rear = 0?
 *   If rear started at 0, first enqueue would be:
 *     rear = (0 + 1) % 18 = 1 → passenger goes to queue[1], skipping queue[0]
 *   That's inefficient, so we use rear = -1 (or capacity - 1 = 17).
 * 
 * Time complexity: O(capacity) = O(18) = O(1) constant
 */
RACManager::RACManager() 
    : front(0), rear(-1), count(0) {
    
    // Initialize all slots to nullptr
    for (int i = 0; i < capacity; ++i) {
        queue[i] = nullptr;
    }
    
    std::cerr << "[RACManager] Initialized with 18 RAC slots" << std::endl;
}

// ============================================================================
// DESTRUCTOR: ~RACManager
// ============================================================================
/*
 * Cleanup: No dynamic memory allocated, so minimal work needed.
 * In production, you might want to track dequeued passengers for auditing.
 * 
 * Time complexity: O(1)
 */
RACManager::~RACManager() {
    std::cerr << "[RACManager] Destructor: RAC queue cleaned" << std::endl;
}

// ============================================================================
// METHOD: isFull
// ============================================================================
bool RACManager::isFull() const {
    return count == capacity;
}

// ============================================================================
// METHOD: isEmpty
// ============================================================================
bool RACManager::isEmpty() const {
    return count == 0;
}

// ============================================================================
// METHOD: enqueue
// ============================================================================
/*
 * Adds a passenger to the RAC queue.
 * 
 * Algorithm:
 *   1. Check if queue is full
 *   2. Move rear pointer forward (circular): rear = (rear + 1) % capacity
 *   3. Place passenger at rear: queue[rear] = &p
 *   4. Update passenger: status=RAC, racSlot=rear
 *   5. Increment count
 *   6. Return true
 * 
 * Modular Arithmetic Explanation:
 * ──────────────────────────────
 * The line: rear = (rear + 1) % capacity
 * 
 * Does circular wrapping:
 *   rear=0:  rear = (0 + 1) % 18 = 1
 *   rear=1:  rear = (1 + 1) % 18 = 2
 *   ...
 *   rear=16: rear = (16 + 1) % 18 = 17
 *   rear=17: rear = (17 + 1) % 18 = 0  ← Wraps back to start!
 * 
 * This creates the circular behavior where the queue "wraps around"
 * the fixed array, reusing slots freed by dequeue operations.
 * 
 * Time complexity: O(1) constant
 * Returns: true if enqueued, false if full
 */
bool RACManager::enqueue(Passenger& p) {
    // Check if RAC is full
    if (isFull()) {
        std::cerr << "[RACManager] ERROR: RAC queue is FULL (18/18)" << std::endl;
        return false;
    }

    // Advance rear pointer with circular wrapping
    // rear = (rear + 1) % capacity moves rear forward, wrapping at capacity
    rear = (rear + 1) % capacity;

    // Place passenger at rear
    queue[rear] = &p;

    // Update passenger record
    p.status = PassengerStatus::RAC;
    p.racSlot = rear;

    // Increment passenger count
    count++;

    std::cerr << "[RACManager] Enqueued " << p.name << " to RAC Slot #" 
              << p.racSlot << " (RAC: " << count << "/18)" << std::endl;

    return true;
}

// ============================================================================
// METHOD: dequeue
// ============================================================================
/*
 * Removes and returns the front passenger (used for promotion to confirmed).
 * 
 * Algorithm:
 *   1. Check if queue is empty - return nullptr if so
 *   2. Get passenger: Passenger* p = queue[front]
 *   3. Clear slot: queue[front] = nullptr (optional but good practice)
 *   4. Move front pointer: front = (front + 1) % capacity
 *   5. Decrement count
 *   6. Return p
 * 
 * Modular Arithmetic Explanation:
 * ──────────────────────────────
 * The line: front = (front + 1) % capacity
 * 
 * Advances front pointer with wrapping (same logic as rear):
 *   front=0:  front = (0 + 1) % 18 = 1
 *   front=1:  front = (1 + 1) % 18 = 2
 *   ...
 *   front=17: front = (17 + 1) % 18 = 0  ← Wraps back!
 * 
 * Visualization of circular queue with 5-element example:
 *   Capacity: [0] [1] [2] [3] [4]
 *   
 *   After enqueuing A, B, C, D, E (full):
 *     front=0 → [A] [B] [C] [D] [E]
 *     rear=4 → ╱                   │
 *   
 *   After dequeueing A (front advances):
 *     front=1 → [ ] [B] [C] [D] [E]
 *     rear=4
 *   
 *   After enqueuing F (rear wraps):
 *     front=1 → [F] [B] [C] [D] [E]
 *     rear=0
 *   
 *   Notice: F goes to index 0, previously occupied by A.
 *           front/rear both wrap, creating a rolling window!
 * 
 * Time complexity: O(1) constant
 * Returns: Pointer to dequeued passenger, or nullptr if empty
 */
Passenger* RACManager::dequeue() {
    // Check if queue is empty
    if (isEmpty()) {
        std::cerr << "[RACManager] ERROR: RAC queue is EMPTY" << std::endl;
        return nullptr;
    }

    // Get passenger from front
    Passenger* p = queue[front];

    // Clear the slot
    queue[front] = nullptr;

    // Advance front pointer with circular wrapping
    // front = (front + 1) % capacity moves front forward, wrapping at capacity
    front = (front + 1) % capacity;

    // Decrement passenger count
    count--;

    std::cerr << "[RACManager] Dequeued " << p->name << " from RAC Slot"
              << " (RAC: " << count << "/18)" << std::endl;

    return p;
}

// ============================================================================
// METHOD: peekFront
// ============================================================================
/*
 * Look at the front passenger without removing them.
 * Useful for checking who will be promoted next.
 * 
 * Time complexity: O(1) constant
 * Returns: Pointer to front passenger, or nullptr if empty
 */
Passenger* RACManager::peekFront() const {
    if (isEmpty()) {
        return nullptr;
    }
    return queue[front];
}

// ============================================================================
// METHOD: printRAC
// ============================================================================
/*
 * Displays all RAC passengers in order (front to rear).
 * 
 * Traversal Logic:
 * ───────────────
 * We can't just iterate 0 to count-1 because front might not be 0.
 * Instead, we iterate count positions starting from front:
 *   
 *   for i = 0 to count-1:
 *       slot = (front + i) % capacity
 *       print queue[slot]
 * 
 * Example with count=3, front=2, capacity=18:
 *   i=0: slot = (2 + 0) % 18 = 2
 *   i=1: slot = (2 + 1) % 18 = 3
 *   i=2: slot = (2 + 2) % 18 = 4
 *   Prints: queue[2], queue[3], queue[4] ✓
 * 
 * Example with count=3, front=17, capacity=18 (wrap case):
 *   i=0: slot = (17 + 0) % 18 = 17
 *   i=1: slot = (17 + 1) % 18 = 0  ← Wraps!
 *   i=2: slot = (17 + 2) % 18 = 1
 *   Prints: queue[17], queue[0], queue[1] ✓
 * 
 * Time complexity: O(count)
 */
void RACManager::printRAC() const {
    std::cout << "\n";
    std::cout << "╔════════════════════════════════════════════════════════════╗" << std::endl;
    std::cout << "║                 RAC QUEUE (CIRCULAR QUEUE)                 ║" << std::endl;
    std::cout << "╚════════════════════════════════════════════════════════════╝" << std::endl;
    std::cout << std::endl;

    if (isEmpty()) {
        std::cout << "RAC Queue is EMPTY" << std::endl;
        std::cout << std::endl;
        return;
    }

    std::cout << "RAC Status: " << count << "/" << capacity << " slots filled" << std::endl;
    std::cout << std::endl;

    // Iterate through queue using circular indexing
    for (int i = 0; i < count; ++i) {
        // Calculate actual slot index: (front + i) % capacity
        int slot = (front + i) % capacity;

        std::cout << "Slot #" << slot << " (Position " << (i + 1) << "/"
                  << count << "): ";

        if (queue[slot]) {
            std::cout << queue[slot]->name << " (PNR: "
                      << queue[slot]->pnr << ")";
            
            // Mark first slot (front)
            if (i == 0) {
                std::cout << " ← FRONT (next to promote)";
            }
        }

        std::cout << std::endl;
    }

    std::cout << std::endl;
}

// ============================================================================
// METHOD: removeBySlot
// ============================================================================
/*
 * Removes a passenger at the given slot index from the circular queue.
 * After removal, compacts remaining entries to maintain circular order
 * and updates racSlot on all remaining passengers.
 *
 * Algorithm:
 *   1. Find which logical position (0..count-1) holds the given slot
 *   2. Shift all subsequent entries one position forward in circular order
 *   3. Clear the old rear slot
 *   4. Adjust rear and count
 *   5. Re-assign racSlot for all remaining passengers
 *
 * Time complexity: O(count)
 */
bool RACManager::removeBySlot(int slot) {
    if (isEmpty()) {
        std::cerr << "[RACManager] ERROR: Cannot remove from empty RAC queue" << std::endl;
        return false;
    }

    // Find the logical index (0-based from front) of the target slot
    int targetIndex = -1;
    for (int i = 0; i < count; ++i) {
        int idx = (front + i) % capacity;
        if (idx == slot && queue[idx] != nullptr) {
            targetIndex = i;
            break;
        }
    }

    if (targetIndex == -1) {
        std::cerr << "[RACManager] ERROR: Slot #" << slot << " not found in RAC queue" << std::endl;
        return false;
    }

    std::cerr << "[RACManager] Removing passenger from RAC Slot #" << slot << std::endl;

    // Shift entries after targetIndex one position forward (toward front)
    for (int i = targetIndex; i < count - 1; ++i) {
        int curr = (front + i) % capacity;
        int next = (front + i + 1) % capacity;
        queue[curr] = queue[next];
    }

    // Clear the old last occupied slot
    int lastSlot = (front + count - 1) % capacity;
    queue[lastSlot] = nullptr;

    // Adjust rear and count
    rear = (count >= 2) ? (front + count - 2) % capacity : (front > 0 ? front - 1 : capacity - 1);
    count--;

    // Update racSlot for all remaining passengers
    for (int i = 0; i < count; ++i) {
        int idx = (front + i) % capacity;
        if (queue[idx] != nullptr) {
            queue[idx]->racSlot = idx;
        }
    }

    std::cerr << "[RACManager] Removed. RAC now: " << count << "/18" << std::endl;
    return true;
}

// ============================================================================
// METHOD: getCount
// ============================================================================
int RACManager::getCount() const {
    return count;
}

// ============================================================================
// METHOD: getCapacity
// ============================================================================
int RACManager::getCapacity() const {
    return capacity;
}

// ============================================================================
// METHOD: getPassengers
// ============================================================================
Passenger** RACManager::getPassengers() const {
    return const_cast<Passenger**>(queue);
}

// ============================================================================
// METHOD: getPassengerByIndex
// ============================================================================
Passenger* RACManager::getPassengerByIndex(int index) const {
    if (index < 0 || index >= capacity) {
        return nullptr;
    }
    return queue[index];
}

