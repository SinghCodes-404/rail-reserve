/*
 * ============================================================================
 * FILE: booking_engine.h
 * DESCRIPTION: Central orchestrator and controller for the railway reservation system
 * 
 * WHY A BOOKING ENGINE:
 * ═════════════════════
 * This is the facade/orchestrator that ties together all the data structures:
 * - ConfirmedList (DoublyLinkedList): 40 confirmed berths
 * - RACManager (CircularQueue): 18 RAC slots
 * - WaitlistManager (LinearQueue): 10 waiting list slots
 * - PNRRegistry (HashMap): O(1) PNR lookups
 * 
 * It implements the core business logic:
 * 1. bookTicket(): Book a ticket with priority for seniors/ladies
 * 2. cancelTicket(): Cancel and trigger full promotion chain
 * 3. getPNRStatus(): Instant passenger status lookup
 * 4. printFullChart(): Generate formatted train chart
 * 5. printAvailabilitySummary(): Show system availability
 * 
 * PROMOTION CHAIN ON CANCELLATION:
 * ════════════════════════════════
 * When a CONFIRMED passenger cancels:
 *   1. Release berth in ConfirmedList
 *   2. If RAC not empty: Promote front RAC → Confirmed berth
 *   3. If WL not empty: Promote front WL → RAC, update WL positions
 * 
 * When an RAC passenger cancels:
 *   1. Remove from RAC (shift remaining)
 *   2. If WL not empty: Promote front WL → RAC
 * 
 * When a WL passenger cancels:
 *   1. Remove from WL, updateWLPositions()
 * 
 * ============================================================================
 */

#ifndef BOOKING_ENGINE_H
#define BOOKING_ENGINE_H

#include "confirmed_list.h"
#include "rac_manager.h"
#include "waitlist_manager.h"
#include "pnr_registry.h"
#include "passenger.h"
#include <string>
#include <vector>
#include <iostream>
#include <iomanip>
#include <deque>

// ============================================================================
// CLASS: BookingEngine
// ============================================================================
/*
 * BookingEngine is the main controller for all railway bookings.
 * 
 * It owns and manages:
 * - ConfirmedList: All confirmed berth assignments
 * - RACManager: All RAC passengers
 * - WaitlistManager: All waiting list passengers
 * - PNRRegistry: All passenger records indexed by PNR
 * 
 * Responsibilities:
 * 1. Receive booking requests with passenger details
 * 2. Assign berths/RAC/WL based on availability and priority
 * 3. Generate unique PNRs and register passengers
 * 4. Handle cancellations with full promotion chain
 * 5. Provide status queries and system summaries
 */
class BookingEngine {
private:
    /*
     * Ownership: BookingEngine owns all four data structures
     * They are allocated in constructor and freed in destructor.
     */
    ConfirmedList* confirmedList;
    RACManager* racManager;
    WaitlistManager* waitlistManager;
    PNRRegistry* pnrRegistry;

    /*
     * Storage for all Passenger objects.
     * This ensures pointers remain valid for the lifetime of the engine.
     * Previously, passengers were created as local variables in bookTicket(),
     * causing dangling pointers when the function returned.
     * 
     * Now all passengers are stored in this deque, which owns their memory.
     * Unlike std::vector, std::deque does not invalidate existing references
     * on push_back, so pointers to passengers remain valid as the collection grows.
     */
    std::deque<Passenger> passengerStore;

    // Holds promotion records from the most recent cancelTicket() call.
    // Cleared at the start of each cancellation. Read via getLastPromotions().
    struct PromotionRecord {
        std::string pnr;
        std::string fromStatus;
        std::string toStatus;
        int berthNumber;  // set when toStatus == "CONFIRMED", else -1
        int racSlot;      // set when toStatus == "RAC", else -1
    };
    std::vector<PromotionRecord> lastPromotions;

public:
    /*
     * Constructor: Initialize the booking engine
     * 
     * Parameters:
     *   totalBerths: Number of confirmed berths (default 40 for standard coach)
     * 
     * Allocates:
     *   - ConfirmedList with totalBerths berths
     *   - RACManager (always 18 slots)
     *   - WaitlistManager (always 10 slots)
     *   - PNRRegistry (empty initially)
     * 
     * Time complexity: O(totalBerths)
     */
    BookingEngine(int totalBerths = 40);

    /*
     * Book a ticket for a new passenger
     * 
     * Priority Logic for LOWER berth assignment:
     *   - Senior citizens: age >= 60
     *   - Ladies: gender == 'F'
     *   These categories try to get LOWER berth first, fallback to other types
     * 
     * Booking Algorithm:
     *   1. Create Passenger object with given details
     *   2. Try to book CONFIRMED berth:
     *      a. If passenger has priority (age>=60 or gender=='F'): prefer LOWER
     *      b. Otherwise: search by preference, fallback to any available
     *      c. If success: assign berth, register in PNRRegistry, return PNR
     *   3. If confirmed full, try RAC:
     *      a. If RAC not full: enqueue, register, return PNR
     *   4. If RAC full, try Waitlist:
     *      a. If WL not full: enqueue, register, return PNR
     *   5. If all full: return "BOOKING_FAILED"
     * 
     * Parameters:
     *   name: Passenger name
     *   age: Passenger age
     *   gender: Passenger gender ('M' or 'F')
     *   preference: Berth preference ("LOWER", "MIDDLE", "UPPER", "SIDE_LOWER")
     * 
     * Returns:
     *   - 6-digit PNR string if booking successful
     *   - "BOOKING_FAILED" if all lists are full
     * 
     * Time complexity: O(n) worst case (berth assignment in confirmed list)
     */
    std::string bookTicket(const std::string& name, int age, char gender, 
                           const std::string& preference);

    /*
     * Cancel a ticket and trigger promotion chain
     * 
     * Cancellation Algorithm:
     *   1. Look up passenger in PNRRegistry by PNR
     *   2. If not found: return false
     *   3. Determine passenger's current status (CONFIRMED/RAC/WAITLIST)
     *   4. Execute status-specific cancellation:
     *      
     *      IF CONFIRMED:
     *        a. Release berth from ConfirmedList
     *        b. Promote chain (check RAC → check WL):
     *           - If RAC not empty:
     *             • Dequeue first RAC passenger
     *             • Assign freed confirmed berth
     *             • Update their status to CONFIRMED
     *             • Log promotion message
     *             • Check if WL now should promote
     *           - If WL not empty (and RAC is now empty after promotion):
     *             • Dequeue first WL passenger
     *             • Enqueue into RAC
     *             • Update status to RAC
     *             • Update all WL positions
     *             • Log promotion message
     *        c. Mark cancelled passenger as CANCELLED
     *        d. Remove from PNRRegistry
     *      
     *      IF RAC:
     *        a. Find and remove passenger from RAC queue
     *        b. Update RAC indices for remaining passengers
     *        c. If WL not empty:
     *           • Dequeue first WL passenger
     *           • Enqueue into RAC
     *           • Update status to RAC
     *           • Update WL positions
     *        d. Mark cancelled passenger as CANCELLED
     *        e. Remove from PNRRegistry
     *      
     *      IF WAITLIST:
     *        a. Find and remove passenger from WL queue
     *        b. Update WL positions for remaining passengers
     *        c. Mark cancelled passenger as CANCELLED
     *        d. Remove from PNRRegistry
     * 
     *   5. Return true
     * 
     * Parameters:
     *   pnr: 6-digit PNR string
     * 
     * Returns:
     *   - true if cancellation successful (including promotion chain)
     *   - false if PNR not found
     * 
     * Time complexity: 
     *   - O(n) for finding and removing from lists
     *   - O(1) for PNR lookup
     *   - Promotion chain adds O(n) updates
     */
    bool cancelTicket(const std::string& pnr);

    /*
     * Get formatted status string for a passenger
     * 
     * Lookup the PNR in registry and return formatted status.
     * 
     * Format examples:
     *   "CONFIRMED | Berth #15 (UPPER) | Rajesh Kumar, Age 45"
     *   "RAC | Slot #5 | Seema Desai, Age 68"
     *   "WAITLIST | Position #3 | Mohit Verma, Age 39"
     *   "NOT_FOUND" if PNR doesn't exist
     * 
     * Parameters:
     *   pnr: 6-digit PNR string
     * 
     * Returns:
     *   - Formatted status string
     *   - "NOT_FOUND" if PNR not in registry
     * 
     * Time complexity: O(1) average (PNR lookup)
     */
    std::string getPNRStatus(const std::string& pnr);

    /*
     * Print complete train chart with all assignments
     * 
     * Displays in tabular format:
     *   - Confirmed berths (all 40, with occupant or "AVAILABLE")
     *   - RAC passengers (if any)
     *   - Waitlist passengers (if any)
     * 
     * Each section has headers and formatting for readability.
     * 
     * Time complexity: O(n) where n = total berths + passengers
     */
    void printFullChart();

    /*
     * Get Passenger object for a PNR (returns pointer or nullptr)
     * 
     * Lookup the PNR in registry and return the Passenger object.
     * 
     * Parameters:
     *   pnr: 6-digit PNR string
     * 
     * Returns:
     *   - Pointer to Passenger object if found
     *   - nullptr if PNR not found
     * 
     * Time complexity: O(1) average (PNR lookup)
     */
    Passenger* getPassenger(const std::string& pnr);

    /*
     * Print availability summary
     * 
     * Single-line format:
     *   Available Berths: 37 | RAC: 5/18 | Waitlist: 7/10
     * 
     * Time complexity: O(1)
     */
    void printAvailabilitySummary();

    /*
     * Save all bookings to file in CSV format
     * 
     * Writes all confirmed, RAC, and waitlist passengers to a CSV file:
     * pnr,name,age,gender,preference,status,berthNumber,racSlot,wlPosition
     * 
     * Parameters:
     *   filename: Path to file for saving
     * 
     * Time complexity: O(n) where n = total passengers
     */
    void saveToFile(const std::string& filename);

    /*
     * Load bookings from file and restore system state
     * 
     * Reads CSV file and reconstructs all bookings without regenerating PNRs.
     * Silently returns if file doesn't exist (first run).
     * 
     * Parameters:
     *   filename: Path to file for loading
     * 
     * Time complexity: O(n) where n = total passengers
     */
    void loadFromFile(const std::string& filename);

    // Returns promotion records from the last cancelTicket() call
    const std::vector<PromotionRecord>& getLastPromotions() const { return lastPromotions; }

    // ── Getters for system state (used by JSON server SUMMARY/CHART) ──

    int getAvailableBerths() const;
    int getTotalBerths() const;        // confirmed capacity (excludes SIDE_LOWER)
    int getRawTotalBerths() const;     // physical berth count (for CHART iteration)
    int getRACCount() const;
    int getRACCapacity() const;
    int getWLCount() const;
    int getWLCapacity() const;

    // Access to internal lists for CHART iteration
    ConfirmedList* getConfirmedList() const;
    RACManager* getRACManager() const;
    WaitlistManager* getWaitlistManager() const;

    /*
     * Destructor: Free all allocated data structures
     * 
     * Deallocates:
     *   - ConfirmedList
     *   - RACManager
     *   - WaitlistManager
     *   - PNRRegistry
     * 
     * Time complexity: O(totalBerths + count)
     */
    ~BookingEngine();
};

#endif // BOOKING_ENGINE_H
