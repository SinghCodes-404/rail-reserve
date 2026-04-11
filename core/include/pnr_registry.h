/*
 * ============================================================================
 * FILE: pnr_registry.h
 * DESCRIPTION: HashMap implementation for PNR (Passenger Name Record) lookup
 * 
 * WHY HASHMAP FOR PNR LOOKUP:
 * ──────────────────────────
 * PNR lookup must be O(1) constant time. An unordered_map (hash map) achieves
 * this via direct key hashing. A sorted map (BST) would give O(log n) —
 * not ideal for frequent status checks during peak booking times.
 * 
 * Key characteristics:
 * - Key: 6-digit PNR string (unique identifier per booking)
 * - Value: Passenger* pointer (not owned by registry, managed elsewhere)
 * - Operations: O(1) average for insert, lookup, delete
 * - Usage: Instant passenger lookup by PNR for status checks
 * 
 * PNR GENERATION STRATEGY:
 * ──────────────────────
 * PNR (Passenger Name Record) in railways is a unique 6-character ID.
 * We generate it as a random 6-digit number: 100000 to 999999.
 * 
 * Format: "XXXXXX" (string with leading zeros if needed)
 * Examples: "123456", "045678", "999999"
 * 
 * Uniqueness: Checked against existing registry entries via collision detection.
 * On collision, regenerate until unique.
 * 
 * HASH COLLISION HANDLING:
 * ───────────────────────
 * Two different PNRs could theoretically hash to the same bucket:
 *   PNR1 = "123456" → hash → bucket[15]
 *   PNR2 = "654321" → hash → bucket[15]  (collision!)
 * 
 * unordered_map handles this via chaining (std::list of key-value pairs per bucket).
 * This is transparent to us — insert and lookup still work correctly.
 * 
 * Load Factor: unordered_map automatically rehashes when load factor > 1.0
 * (average chain length > 1), maintaining O(1) average performance.
 * 
 * ============================================================================
 */

#ifndef PNR_REGISTRY_H
#define PNR_REGISTRY_H

#include "passenger.h"
#include <unordered_map>
#include <string>
#include <iostream>

// ============================================================================
// CLASS: PNRRegistry
// ============================================================================
/*
 * PNRRegistry manages the central passenger database indexed by PNR.
 * 
 * Responsibilities:
 * 1. Generate unique 6-digit PNR numbers
 * 2. Register passengers with auto-generated PNRs
 * 3. Provide O(1) lookup by PNR
 * 4. Handle cancellations (remove from registry)
 * 5. Display all registered passengers
 * 
 * Data Structure:
 *   unordered_map<string, Passenger*>
 *   Key: PNR ("123456")
 *   Value: pointer to Passenger object (owned by ConfirmedList/RACManager/WaitlistManager)
 */
class PNRRegistry {
private:
    /*
     * Hash map for O(1) PNR lookups
     * Maps PNR string → Passenger pointer
     * 
     * Note: Passenger objects are NOT owned by this registry.
     * They are managed by ConfirmedList, RACManager, or WaitlistManager.
     * This is just a lookup index.
     */
    std::unordered_map<std::string, Passenger*> registry;

    /*
     * Private counter for statistics
     */
    int totalRegistered;

    /*
     * Generate a unique 6-digit PNR
     * 
     * Algorithm:
     *   1. Generate random number 100000-999999
     *   2. Convert to string
     *   3. Check if PNR already exists in registry
     *   4. If exists (collision), retry
     *   5. Return when unique PNR found
     * 
     * Time complexity: O(1) average (assuming low collision rate)
     *                 O(k) worst case (k = number of retries)
     * 
     * Returns: Unique 6-digit PNR as string
     */
    std::string generateUniquePNR();

public:
    /*
     * Constructor: Initialize empty registry
     * Time complexity: O(1)
     */
    PNRRegistry();

    /*
     * Register a new passenger and assign PNR
     * 
     * Algorithm:
     *   1. Generate unique PNR via generateUniquePNR()
     *   2. Set passenger.pnr = generated PNR
     *   3. Insert into registry: registry[pnr] = &p
     *   4. Increment totalRegistered
     *   5. Return PNR
     * 
     * Time complexity: O(1) average
     * Returns: The generated PNR string
     */
    std::string registerPassenger(Passenger& p);

    /*
     * Lookup a passenger by PNR
     * 
     * Algorithm:
     *   1. Check if PNR exists in registry via registry.find(pnr)
     *   2. If found: return passenger pointer
     *   3. If not found: return nullptr
     * 
     * Time complexity: O(1) average (direct hash lookup)
     * Returns: Pointer to passenger, or nullptr if not found
     */
    Passenger* lookup(const std::string& pnr) const;

    /*
     * Remove a passenger from registry (on cancellation)
     * 
     * Algorithm:
     *   1. Find PNR in registry
     *   2. If found: erase from map, decrement counter, return true
     *   3. If not found: return false
     * 
     * Time complexity: O(1) average
     * Returns: true if removed, false if PNR not found
     */
    bool remove(const std::string& pnr);

    /*
     * Display all registered passengers
     * Shows PNR, name, status, current position (berth/RAC slot/WL position)
     * 
     * Algorithm:
     *   - Iterate through all entries in unordered_map
     *   - For each entry, print passenger info and current status
     * 
     * Time complexity: O(n) where n = totalRegistered
     */
    void printAll() const;

    /*
     * Get total number of registered passengers
     * Returns: totalRegistered
     * Time complexity: O(1)
     */
    int getTotalRegistered() const;

    /*
     * Destructor: Clean up (no dynamic allocation needed)
     * Time complexity: O(1)
     */
    ~PNRRegistry();

    /*
     * Direct insert with pre-assigned PNR (for loading from file)
     * 
     * Used when restoring bookings from file, where PNR already exists.
     * Does NOT generate a new PNR, just inserts the passenger with given PNR.
     * 
     * Time complexity: O(1) average
     * Returns: true if inserted, false if PNR already exists
     */
    bool insertWithPNR(const std::string& pnr, Passenger* passenger);
};

#endif // PNR_REGISTRY_H

