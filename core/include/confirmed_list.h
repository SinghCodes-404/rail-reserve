/*
 * ============================================================================
 * FILE: confirmed_list.h
 * DESCRIPTION: DoublyLinkedList implementation for confirmed berths
 * 
 * WHY DOUBLYLINKEDLIST FOR CONFIRMED BERTHS:
 * - Efficient insertion and deletion: O(n) worst case, but O(1) once position found
 * - Bidirectional traversal: needed for chart generation (forward and backward)
 * - Natural ordering: berths are naturally ordered by berth number
 * - Each node is a Berth, making it easy to track occupancy and passenger info
 * 
 * REAL IRCTC COACH LAYOUT:
 * Berth 1-8:   LOWER (side & center)
 * Berth 9-16:  MIDDLE
 * Berth 17-24: UPPER
 * Berth 25-32: LOWER (side & center)
 * Berth 33-40: SIDE_LOWER (RAC slots, handled separately in RACManager)
 * 
 * ============================================================================
 */

#ifndef CONFIRMED_LIST_H
#define CONFIRMED_LIST_H

#include "berth.h"
#include <iostream>

// ============================================================================
// STRUCT: Node
// ============================================================================
/*
 * Node is the fundamental building block of the DoublyLinkedList.
 * Each node contains a Berth and pointers to previous and next nodes.
 * 
 * Data layout:
 *   [prev*] ←→ [Berth] ←→ [next*]
 */
struct Node {
    Berth data;           // The berth information (includes occupant pointer)
    Node* prev;           // Pointer to previous node in the list
    Node* next;           // Pointer to next node in the list

    // Constructor
    Node(int berthNum, BerthType type)
        : data(berthNum, type), prev(nullptr), next(nullptr) {}
};

// ============================================================================
// CLASS: ConfirmedList
// ============================================================================
/*
 * ConfirmedList manages all confirmed berths using a doubly linked list.
 * 
 * Key responsibilities:
 * 1. Initialize 40 berths with correct types based on IRCTC layout
 * 2. Assign berths to passengers based on preference
 * 3. Release berths when passengers cancel
 * 4. Generate train chart with all berth assignments
 * 5. Track availability and occupancy statistics
 */
class ConfirmedList {
private:
    Node* head;               // Points to first node (Berth #1)
    Node* tail;               // Points to last node (Berth #totalBerths)
    int totalBerths;          // Total berths in coach (typically 40)
    int occupiedBerths;       // Current count of occupied berths
    int confirmedCapacity;    // Non-SIDE_LOWER berths (the actual assignable confirmed count)

    /*
     * Helper method: Determine berth type based on berth number
     * Follows IRCTC real coach layout:
     *   1-8:   LOWER
     *   9-16:  MIDDLE
     *   17-24: UPPER
     *   25-32: LOWER
     *   33-40: SIDE_LOWER
     */
    BerthType getBerthType(int berthNumber) const;

    /*
     * Helper method: Find first available berth with matching preference
     * Traverses the linked list looking for matching type and availability.
     * Time complexity: O(n) where n = totalBerths
     */
    Node* findBerthByPreference(BerthType preference);

    /*
     * Helper method: Find first available berth (any type)
     * Falls back when preferred type is unavailable.
     * Time complexity: O(n)
     */
    Node* findFirstAvailable();

    /*
     * Helper method: Find berth node by berth number
     * Traverses list to locate specific berth.
     * Time complexity: O(n)
     */
    Node* findBerthByNumber(int berthNumber);

public:
    /*
     * Constructor: Initialize all 40 berths as unoccupied nodes
     * Creates a doubly linked list with proper prev/next pointers.
     * Time complexity: O(totalBerths)
     */
    ConfirmedList(int totalBerths = 40);

    /*
     * Destructor: Free all node allocations
     * Traverses and deletes each node to prevent memory leaks.
     * Time complexity: O(totalBerths)
     */
    ~ConfirmedList();

    /*
     * Check if any berths are available
     * Returns: true if availableCount > 0
     * Time complexity: O(1)
     */
    bool hasAvailability() const;

    /*
     * Assign a berth to a passenger
     * Algorithm:
     *   1. Convert passenger preference to BerthType
     *   2. Try to find matching berth type
     *   3. If not found, find any available berth
     *   4. Set occupant and mark as occupied
     *   5. Return pointer to assigned berth (or nullptr if failed)
     * 
     * Time complexity: O(n) - worst case traverses entire list
     * Returns: Pointer to assigned Berth, or nullptr if none available
     */
    Berth* assignBerth(Passenger& p);

    /*
     * Release a berth when passenger cancels
     * Sets isOccupied = false and clears occupant pointer.
     * Time complexity: O(n) - finds berth by number then releases
     * Returns: true if successful, false if berth not found
     */
    bool releaseBerth(int berthNumber);

    /*
     * Generate and print train chart
     * Displays all berths in order (1 to totalBerths):
     *   - Berth number, type, occupancy status
     *   - If occupied: passenger name and PNR
     *   - If empty: "AVAILABLE"
     * 
     * Traverses entire list: O(n)
     */
    void printChart() const;

    /*
     * Get count of available berths
     * Returns: totalBerths - occupiedBerths
     * Time complexity: O(1)
     */
    int getAvailableCount() const;

    /*
     * Get count of occupied berths
     * Returns: occupiedBerths
     * Time complexity: O(1)
     */
    int getOccupiedCount() const;

    /*
     * Get total berths in this list
     * Returns: totalBerths
     * Time complexity: O(1)
     */
    int getTotalBerths() const;     // confirmed (non-SIDE_LOWER) capacity
    int getRawTotalBerths() const;  // physical berth count including SIDE_LOWER (for chart iteration)

    /*
     * Get passenger pointer at a specific berth number
     * Returns: Pointer to Passenger if berth is occupied, nullptr otherwise
     * Time complexity: O(n)
     */
    Passenger* getPassenger(int berthNumber);

    /*
     * Assign a berth using specific berth number and passenger
     * Used during loading from file to restore exact berth assignments.
     * Time complexity: O(n)
     * Returns: Pointer to assigned Berth, or nullptr if failed
     */
    Berth* assignBerth(int berthNumber, Passenger& p);
};
#endif // CONFIRMED_LIST_H
