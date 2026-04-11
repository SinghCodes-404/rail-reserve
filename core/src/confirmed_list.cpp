/*
 * ============================================================================
 * FILE: confirmed_list.cpp
 * DESCRIPTION: Implementation of ConfirmedList (DoublyLinkedList)
 * ============================================================================
 */

#include "../include/confirmed_list.h"

// ============================================================================
// HELPER METHOD: getBerthType
// ============================================================================
/*
 * Maps berth number to its type based on IRCTC coach layout.
 * 
 * Layout (40 berths total):
 *   Berth 1-8:    LOWER (positions L1, L2, L3, L4, L5, L6, L7, L8)
 *   Berth 9-16:   MIDDLE (positions M1, M2, M3, M4, M5, M6, M7, M8)
 *   Berth 17-24:  UPPER (positions U1, U2, U3, U4, U5, U6, U7, U8)
 *   Berth 25-32:  LOWER (positions L9, L10, L11, L12, L13, L14, L15, L16)
 *   Berth 33-40:  SIDE_LOWER (RAC slots, typically S1-S8 on each side)
 */
BerthType ConfirmedList::getBerthType(int berthNumber) const {
    if (berthNumber >= 1 && berthNumber <= 8) {
        return BerthType::LOWER;
    } else if (berthNumber >= 9 && berthNumber <= 16) {
        return BerthType::MIDDLE;
    } else if (berthNumber >= 17 && berthNumber <= 24) {
        return BerthType::UPPER;
    } else if (berthNumber >= 25 && berthNumber <= 32) {
        return BerthType::LOWER;
    } else if (berthNumber >= 33 && berthNumber <= 40) {
        return BerthType::SIDE_LOWER;
    }
    return BerthType::LOWER;  // Default fallback
}

// ============================================================================
// HELPER METHOD: findBerthByPreference
// ============================================================================
/*
 * Scans the doubly linked list to find the first available berth
 * matching the passenger's preference.
 * 
 * Pointer manipulation:
 *   - Start at head (first berth)
 *   - Traverse using current->next until we find match or reach nullptr
 *   - Check if berth type matches preference AND berth is not occupied
 * 
 * Time complexity: O(n) where n = totalBerths (worst case full scan)
 * Space complexity: O(1) - only uses pointers, no extra data structures
 */
Node* ConfirmedList::findBerthByPreference(BerthType preference) {
    // Start traversal from head (first berth in list)
    Node* current = head;

    // Traverse list until we find match or reach end (nullptr)
    while (current != nullptr) {
        // Skip SIDE_LOWER berths — those are RAC slots managed by RACManager,
        // not regular confirmed berths.
        if (current->data.type == BerthType::SIDE_LOWER) {
            current = current->next;
            continue;
        }
        // Check if this berth matches preference AND is available
        if (current->data.type == preference && !current->data.isOccupied) {
            return current;  // Found! Return pointer to this node
        }
        // Move to next node using next pointer
        current = current->next;
    }

    // No matching berth found - return nullptr
    return nullptr;
}

// ============================================================================
// HELPER METHOD: findFirstAvailable
// ============================================================================
/*
 * Fallback method: finds ANY available berth regardless of type.
 * Used when passenger's preferred type is fully booked.
 * 
 * Pointer manipulation: Same as above, but ignores type matching.
 */
Node* ConfirmedList::findFirstAvailable() {
    Node* current = head;

    while (current != nullptr) {
        // Skip SIDE_LOWER berths — those are RAC slots, not confirmed berths
        if (current->data.type == BerthType::SIDE_LOWER) {
            current = current->next;
            continue;
        }
        // Check only if berth is available (not occupied)
        if (!current->data.isOccupied) {
            return current;  // Found an available berth
        }
        current = current->next;
    }

    return nullptr;  // All berths occupied
}

// ============================================================================
// HELPER METHOD: findBerthByNumber
// ============================================================================
/*
 * Locates a specific berth by its berth number.
 * Used by releaseBerth() and other lookup operations.
 * 
 * Time complexity: O(n) - linear search through linked list
 */
Node* ConfirmedList::findBerthByNumber(int berthNumber) {
    Node* current = head;

    while (current != nullptr) {
        if (current->data.berthNumber == berthNumber) {
            return current;  // Found the berth
        }
        current = current->next;
    }

    return nullptr;  // Berth not found
}

// ============================================================================
// CONSTRUCTOR: ConfirmedList
// ============================================================================
/*
 * Initializes the doubly linked list with all berths.
 * 
 * Algorithm:
 *   1. Initialize head and tail pointers to nullptr
 *   2. For each berth number (1 to totalBerths):
 *      a. Create new Node with berth number and type
 *      b. Link it to previous node (set prev/next pointers)
 *      c. Update tail to point to new node
 *   3. Set occupiedBerths = 0 (all empty initially)
 * 
 * Pointer manipulation diagram:
 *   head→[N1]←→[N2]←→[N3]←→...←→[N40]←tail
 * 
 * Time complexity: O(totalBerths) - linear creation
 * Space complexity: O(totalBerths) - allocates totalBerths nodes
 */
ConfirmedList::ConfirmedList(int total)
    : head(nullptr), tail(nullptr), totalBerths(total), occupiedBerths(0), confirmedCapacity(0) {

    // Create all berths as a doubly linked list
    for (int i = 1; i <= totalBerths; ++i) {
        // Create new node for this berth
        Node* newNode = new Node(i, getBerthType(i));

        if (head == nullptr) {
            // First node: it becomes both head and tail
            head = newNode;
            tail = newNode;
            // newNode->prev and newNode->next already nullptr (from constructor)
        } else {
            // Not first node: link it to the tail
            // Pointer manipulation:
            //   [old_tail] ←→ [new_node]
            tail->next = newNode;      // Link old tail's next to new node
            newNode->prev = tail;       // Link new node's prev to old tail
            newNode->next = nullptr;    // New node is now the tail
            tail = newNode;             // Move tail pointer forward
        }
        // Count non-SIDE_LOWER berths as the true confirmed capacity
        if (getBerthType(i) != BerthType::SIDE_LOWER) {
            confirmedCapacity++;
        }
    }

    std::cerr << "[ConfirmedList] Initialized with " << totalBerths
              << " berths (" << confirmedCapacity << " confirmed, "
              << (totalBerths - confirmedCapacity) << " SIDE_LOWER/RAC)" << std::endl;
}

// ============================================================================
// DESTRUCTOR: ~ConfirmedList
// ============================================================================
/*
 * Frees all allocated nodes to prevent memory leaks.
 * 
 * Algorithm:
 *   1. Start at head
 *   2. Traverse through list, deleting each node
 *   3. Move forward using next pointer before deleting
 *      (can't access node after deletion)
 * 
 * Important: Must save next pointer BEFORE deleting current node!
 *   ✗ WRONG:  delete current; current = current->next;  // Use-after-free!
 *   ✓ RIGHT:  Node* temp = current->next; delete current; current = temp;
 * 
 * Time complexity: O(totalBerths)
 * Space complexity: O(1)
 */
ConfirmedList::~ConfirmedList() {
    Node* current = head;

    while (current != nullptr) {
        // Save next pointer BEFORE deletion (critical!)
        Node* nextNode = current->next;
        
        // Delete current node
        delete current;
        
        // Move to next node
        current = nextNode;
    }

    head = nullptr;
    tail = nullptr;
    std::cerr << "[ConfirmedList] Destructor: freed all nodes" << std::endl;
}

// ============================================================================
// METHOD: hasAvailability
// ============================================================================
bool ConfirmedList::hasAvailability() const {
    return getAvailableCount() > 0;
}

// ============================================================================
// METHOD: assignBerth
// ============================================================================
/*
 * Core booking algorithm: Assigns a berth to a passenger.
 * 
 * Decision tree:
 *   1. Parse passenger preference string to BerthType enum
 *   2. Try to find berth matching preference
 *   3. If found: assign and return
 *   4. If not found: try to find ANY available berth
 *   5. If still not found: return nullptr (booking failed)
 * 
 * Assignment process:
 *   - Set berth.isOccupied = true
 *   - Set berth.occupant = &p (pointer to passenger)
 *   - Set passenger.berthNumber
 *   - Set passenger.status = CONFIRMED
 *   - Increment occupiedBerths counter
 * 
 * Returns: Pointer to assigned Berth (or nullptr if failed)
 * Time complexity: O(n) - one or two list traversals
 */
Berth* ConfirmedList::assignBerth(Passenger& p) {
    // Step 1: Convert preference string to BerthType
    BerthType prefType;
    if (p.preference == "LOWER") {
        prefType = BerthType::LOWER;
    } else if (p.preference == "MIDDLE") {
        prefType = BerthType::MIDDLE;
    } else if (p.preference == "UPPER") {
        prefType = BerthType::UPPER;
    } else {
        prefType = BerthType::LOWER;  // Default
    }

    // Step 2: Try to find berth matching preference
    Node* assignedNode = findBerthByPreference(prefType);

    // Step 3: If preferred type unavailable, try any berth
    if (assignedNode == nullptr) {
        std::cerr << "[ConfirmedList] Preference (" << p.preference 
                  << ") unavailable, finding any available berth..." << std::endl;
        assignedNode = findFirstAvailable();
    }

    // Step 4: If no berth available at all, return nullptr
    if (assignedNode == nullptr) {
        std::cerr << "[ConfirmedList] ERROR: No berths available for " 
                  << p.name << std::endl;
        return nullptr;
    }

    // Step 5: Assign passenger to berth
    assignedNode->data.isOccupied = true;
    assignedNode->data.occupant = &p;  // Store pointer to passenger

    // Step 6: Update passenger record
    p.berthNumber = assignedNode->data.berthNumber;
    p.status = PassengerStatus::CONFIRMED;

    // Step 7: Update counter
    occupiedBerths++;

    std::cerr << "[ConfirmedList] Assigned " << p.name << " to Berth #" 
              << p.berthNumber << " (" << berthTypeToString(assignedNode->data.type) 
              << ")" << std::endl;

    return &(assignedNode->data);  // Return pointer to Berth
}

// ============================================================================
// METHOD: releaseBerth
// ============================================================================
/*
 * Releases a berth when a passenger cancels.
 * 
 * Process:
 *   1. Find berth by number
 *   2. Mark as unoccupied
 *   3. Clear occupant pointer
 *   4. Decrement occupiedBerths counter
 *   5. Return success/failure
 * 
 * Time complexity: O(n) - linear search
 * Returns: true if released, false if berth not found
 */
bool ConfirmedList::releaseBerth(int berthNumber) {
    // Find the berth
    Node* berthNode = findBerthByNumber(berthNumber);

    if (berthNode == nullptr) {
        std::cerr << "[ConfirmedList] ERROR: Berth #" << berthNumber 
                  << " not found" << std::endl;
        return false;
    }

    if (!berthNode->data.isOccupied) {
        std::cerr << "[ConfirmedList] WARNING: Berth #" << berthNumber 
                  << " is already empty" << std::endl;
        return false;
    }

    // Release the berth
    if (berthNode->data.occupant) {
        std::cerr << "[ConfirmedList] Released Berth #" << berthNumber 
                  << " from " << berthNode->data.occupant->name << std::endl;
    }

    berthNode->data.isOccupied = false;
    berthNode->data.occupant = nullptr;
    occupiedBerths--;

    return true;
}

// ============================================================================
// METHOD: printChart
// ============================================================================
/*
 * Generates and displays the train chart.
 * Shows all berths in order with occupant information.
 * 
 * Traversal:
 *   - Start at head (Berth #1)
 *   - Iterate using current->next
 *   - Print berth info and occupant or "AVAILABLE"
 *   - Continue until current->next == nullptr
 * 
 * Time complexity: O(n) - traverses entire list
 */
void ConfirmedList::printChart() const {
    std::cout << "\n";
    std::cout << "╔════════════════════════════════════════════════════════════╗" << std::endl;
    std::cout << "║                    TRAIN CHART (CONFIRMED BERTHS)          ║" << std::endl;
    std::cout << "╚════════════════════════════════════════════════════════════╝" << std::endl;
    std::cout << std::endl;

    Node* current = head;
    int count = 0;

    while (current != nullptr) {
        // Print berth header
        std::cout << "Berth #" << current->data.berthNumber << " ("
                  << berthTypeToString(current->data.type) << ") - ";

        // Print occupancy status
        if (current->data.isOccupied && current->data.occupant) {
            std::cout << "✓ OCCUPIED: " << current->data.occupant->name
                      << " (PNR: " << current->data.occupant->pnr << ")";
        } else {
            std::cout << "○ AVAILABLE";
        }

        std::cout << std::endl;

        // Move to next node
        current = current->next;
        count++;
    }

    std::cout << std::endl;
    std::cout << "Total: " << count << " berths | Occupied: " << occupiedBerths
              << " | Available: " << (totalBerths - occupiedBerths) << std::endl;
    std::cout << std::endl;
}

// ============================================================================
// METHOD: getAvailableCount
// ============================================================================
int ConfirmedList::getAvailableCount() const {
    // Only count assignable (non-SIDE_LOWER) berths as "available"
    return confirmedCapacity - occupiedBerths;
}

// ============================================================================
// METHOD: getOccupiedCount
// ============================================================================
int ConfirmedList::getOccupiedCount() const {
    return occupiedBerths;
}

// ============================================================================
// METHOD: getTotalBerths
// ============================================================================
int ConfirmedList::getTotalBerths() const {
    // Return the assignable confirmed berth count (excludes SIDE_LOWER/RAC slots)
    return confirmedCapacity;
}

int ConfirmedList::getRawTotalBerths() const {
    return totalBerths;
}

// ============================================================================
// METHOD: getPassenger
// ============================================================================
Passenger* ConfirmedList::getPassenger(int berthNumber) {
    Node* berth = findBerthByNumber(berthNumber);
    if (berth != nullptr && berth->data.isOccupied) {
        return berth->data.occupant;
    }
    return nullptr;
}

// ============================================================================
// METHOD: assignBerth (overload for specific berth number)
// ============================================================================
Berth* ConfirmedList::assignBerth(int berthNumber, Passenger& p) {
    Node* berth = findBerthByNumber(berthNumber);
    if (berth == nullptr || berth->data.isOccupied) {
        return nullptr;  // Berth not found or already occupied
    }
    
    berth->data.occupant = &p;
    berth->data.isOccupied = true;
    occupiedBerths++;
    
    // Update passenger berth info
    p.berthNumber = berthNumber;
    
    return &(berth->data);
}

