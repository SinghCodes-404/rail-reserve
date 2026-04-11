/*
 * ============================================================================
 * FILE: pnr_registry.cpp
 * DESCRIPTION: Implementation of PNRRegistry (HashMap)
 * ============================================================================
 */

#include "../include/pnr_registry.h"
#include <cstdlib>
#include <ctime>
#include <sstream>
#include <iomanip>

// ============================================================================
// CONSTRUCTOR: PNRRegistry
// ============================================================================
/*
 * Initializes empty registry and seeds random number generator.
 * 
 * Setup:
 *   - registry: empty unordered_map
 *   - totalRegistered: 0
 *   - Seed rand() with current time for randomness
 * 
 * Time complexity: O(1)
 */
PNRRegistry::PNRRegistry() 
    : totalRegistered(0) {
    
    // Seed random number generator (done once at program start ideally)
    srand(static_cast<unsigned int>(time(nullptr)));
    
    std::cerr << "[PNRRegistry] Initialized empty PNR registry" << std::endl;
}

// ============================================================================
// DESTRUCTOR: ~PNRRegistry
// ============================================================================
/*
 * Cleanup: Registry doesn't own Passenger objects, so minimal work.
 * The unordered_map destructor handles its own memory (just the map structure).
 * 
 * Time complexity: O(1)
 */
PNRRegistry::~PNRRegistry() {
    std::cerr << "[PNRRegistry] Destructor: registry cleaned" << std::endl;
}

// ============================================================================
// PRIVATE METHOD: generateUniquePNR
// ============================================================================
/*
 * Generates a unique 6-digit PNR.
 * 
 * Algorithm:
 * ─────────
 *   1. Generate random number between 100000 and 999999
 *   2. Convert to string
 *   3. Check if already in registry (collision check)
 *   4. If collision: retry (regenerate)
 *   5. Return when unique
 * 
 * HASH COLLISION EXPLANATION:
 * ───────────────────────────
 * Even though our PNRs are uniformly random 6-digit numbers,
 * they hash into buckets in the unordered_map.
 * 
 * Two different PNRs could hash to the same bucket:
 *   Example (pseudo-hash):
 *     PNR "123456" → hash % 16 = 5 → bucket[5]
 *     PNR "654321" → hash % 16 = 5 → bucket[5]  (collision!)
 * 
 * unordered_map handles this via separate chaining:
 *   bucket[5] = [("123456", ptr1) → ("654321", ptr2) → ...]
 * 
 * When we lookup("654321"), the map:
 *   1. Hashes "654321" → bucket[5]
 *   2. Traverses chain until key matches
 *   3. Returns associated value
 * 
 * This is transparent to us; insert/lookup still work correctly.
 * Load factor (average chain length) is kept ≤ 1.0 by automatic rehashing.
 * 
 * For PNR collision (same PNR generated twice):
 *   This is extremely unlikely with 900,000 possible values.
 *   But we check anyway for correctness.
 * 
 * Time complexity: O(1) average (assuming low collision rate)
 *                 O(k) worst case if we retry k times (very rare)
 */
std::string PNRRegistry::generateUniquePNR() {
    std::string pnr;
    
    while (true) {
        // Generate random 6-digit number (100000-999999)
        int randomNum = 100000 + (rand() % 900000);
        
        // Convert to string
        std::ostringstream oss;
        oss << randomNum;
        pnr = oss.str();
        
        // Check if this PNR already exists in registry
        if (registry.find(pnr) == registry.end()) {
            // Not found! This PNR is unique.
            return pnr;
        }
        
        // Collision detected - retry
        std::cerr << "[PNRRegistry] PNR collision detected for " << pnr 
                  << ", retrying..." << std::endl;
    }
}

// ============================================================================
// PUBLIC METHOD: registerPassenger
// ============================================================================
/*
 * Registers a new passenger and assigns a unique PNR.
 * 
 * Algorithm:
 *   1. Generate unique PNR
 *   2. Assign to passenger: p.pnr = generated_pnr
 *   3. Insert into registry: registry[pnr] = &p
 *   4. Increment totalRegistered
 *   5. Return PNR
 * 
 * Time complexity: O(1) average
 */
std::string PNRRegistry::registerPassenger(Passenger& p) {
    // Generate unique PNR
    std::string pnr = generateUniquePNR();
    
    // Assign to passenger
    p.pnr = pnr;
    
    // Insert into registry (hash map insertion)
    // This operation:
    //   1. Hashes the key (PNR string)
    //   2. Places in appropriate bucket
    //   3. Stores the value (passenger pointer)
    // Average O(1), worst case O(n) if table needs rehashing
    registry[pnr] = &p;
    
    // Update counter
    totalRegistered++;
    
    std::cerr << "[PNRRegistry] Registered " << p.name << " with PNR: " 
              << pnr << " (Total: " << totalRegistered << ")" << std::endl;
    
    return pnr;
}

// ============================================================================
// PUBLIC METHOD: lookup
// ============================================================================
/*
 * Looks up a passenger by PNR.
 * 
 * Algorithm:
 *   1. Use registry.find(pnr) for O(1) average search
 *      - Hashes the PNR key
 *      - Looks in appropriate bucket
 *      - Compares key with entries in bucket
 *   2. If found (iterator != end()): return value (passenger pointer)
 *   3. If not found: return nullptr
 * 
 * Time complexity: O(1) average (direct hash lookup)
 *                 O(n) worst case (full table scan if very high collisions)
 *                 But in practice: O(1)
 * 
 * Returns: Pointer to passenger, or nullptr if not found
 */
Passenger* PNRRegistry::lookup(const std::string& pnr) const {
    // Find returns an iterator (or end() if not found)
    auto it = registry.find(pnr);
    
    if (it != registry.end()) {
        // Found! Return the pointer
        return it->second;
    } else {
        // Not found
        return nullptr;
    }
}

// ============================================================================
// PUBLIC METHOD: remove
// ============================================================================
/*
 * Removes a passenger from registry (on cancellation).
 * 
 * Algorithm:
 *   1. Attempt to erase the PNR from registry
 *   2. erase() returns number of elements removed (0 or 1 for unique key)
 *   3. If removed: decrement counter, return true
 *   4. If not found: return false
 * 
 * Time complexity: O(1) average
 */
bool PNRRegistry::remove(const std::string& pnr) {
    // erase returns number of elements removed
    // For unordered_map with unique keys: returns 0 or 1
    size_t removed = registry.erase(pnr);
    
    if (removed > 0) {
        totalRegistered--;
        std::cerr << "[PNRRegistry] Removed PNR: " << pnr 
                  << " from registry (Total: " << totalRegistered << ")" << std::endl;
        return true;
    } else {
        std::cerr << "[PNRRegistry] ERROR: PNR " << pnr << " not found in registry" << std::endl;
        return false;
    }
}

// ============================================================================
// PUBLIC METHOD: printAll
// ============================================================================
/*
 * Displays all registered passengers with their current status.
 * 
 * Algorithm:
 *   - Use range-based for loop to iterate through all entries
 *   - For each pair<key, value> (PNR, Passenger*):
 *       - Print PNR, name, age, gender, current status, and position
 * 
 * Important: unordered_map iteration order is NOT guaranteed.
 * Iteration is in arbitrary (hash-determined) order, not insertion order.
 * This is fine for display purposes.
 * 
 * Time complexity: O(n) where n = totalRegistered
 */
void PNRRegistry::printAll() const {
    std::cout << "\n";
    std::cout << "╔════════════════════════════════════════════════════════════╗" << std::endl;
    std::cout << "║              PNR REGISTRY (ALL REGISTERED PASSENGERS)       ║" << std::endl;
    std::cout << "╚════════════════════════════════════════════════════════════╝" << std::endl;
    std::cout << std::endl;

    if (registry.empty()) {
        std::cout << "Registry is EMPTY" << std::endl;
        std::cout << std::endl;
        return;
    }

    std::cout << "Total Registered: " << totalRegistered << std::endl;
    std::cout << std::endl;

    // Iterate through all entries in the hash map
    // Note: iteration order is arbitrary (not sorted)
    for (const auto& entry : registry) {
        const std::string& pnr = entry.first;      // Key
        Passenger* passenger = entry.second;       // Value

        if (passenger) {
            std::cout << "PNR: " << pnr << " | Name: " << passenger->name
                      << " | Age: " << passenger->age << " | Gender: " << passenger->gender
                      << " | Status: ";
            
            // Print status
            switch (passenger->status) {
                case PassengerStatus::CONFIRMED:
                    std::cout << "CONFIRMED (Berth #" << passenger->berthNumber << ")";
                    break;
                case PassengerStatus::RAC:
                    std::cout << "RAC (Slot #" << passenger->racSlot << ")";
                    break;
                case PassengerStatus::WAITLIST:
                    std::cout << "WAITLIST (WL/#" << (passenger->wlPosition + 1) << ")";
                    break;
                case PassengerStatus::CANCELLED:
                    std::cout << "CANCELLED";
                    break;
                default:
                    std::cout << "UNKNOWN";
            }
            
            std::cout << std::endl;
        }
    }

    std::cout << std::endl;
}

// ============================================================================
// PUBLIC METHOD: getTotalRegistered
// ============================================================================
/*
 * Returns the total count of registered passengers.
 * 
 * Time complexity: O(1)
 */
int PNRRegistry::getTotalRegistered() const {
    return totalRegistered;
}

// ============================================================================
// PUBLIC METHOD: insertWithPNR
// ============================================================================
/*
 * Direct insert with pre-assigned PNR (for loading from file)
 * 
 * Used when restoring bookings from file, where PNR already exists.
 * Does NOT generate a new PNR, just inserts the passenger with given PNR.
 * 
 * Time complexity: O(1) average
 */
bool PNRRegistry::insertWithPNR(const std::string& pnr, Passenger* passenger) {
    if (passenger == nullptr) {
        return false;
    }
    
    // Check if PNR already exists
    if (registry.find(pnr) != registry.end()) {
        return false;  // PNR already exists
    }
    
    // Insert with the given PNR
    registry[pnr] = passenger;
    totalRegistered++;
    
    return true;
}

