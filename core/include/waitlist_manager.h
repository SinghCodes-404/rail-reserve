/*
 * ============================================================================
 * FILE: waitlist_manager.h
 * DESCRIPTION: LinearQueue implementation for Waiting List
 * 
 * WHY LINEARQUEUE FOR WAITING LIST:
 * ────────────────────────────────
 * Linear queue enforces fairness — first come first served.
 * WL positions are dynamic and update on every promotion.
 * 
 * Key characteristics:
 * - Fixed capacity: max 10 passengers (per coach policy)
 * - Simple FIFO: enqueue adds to rear, dequeue removes from front
 * - Dynamic positioning: WL/1, WL/2, ..., WL/10
 * - Efficient ops: O(1) for enqueue/dequeue, O(count) for position updates
 * - No resizing: fixed array avoids allocation overhead
 * 
 * WAITING LIST MECHANICS:
 * ──────────────────────
 * When a passenger cancels from RAC:
 *   1. Front RAC passenger → promoted to confirmed berth
 *   2. Front WL passenger → promoted to RAC
 *   3. All remaining WL passengers' positions decrease by 1
 * 
 * Example flow:
 *   Initial WL: [Passenger1] [Passenger2] [Passenger3]
 *   Positions:  WL/1         WL/2         WL/3
 *   
 *   After dequeue (Passenger1 promoted to RAC):
 *   Updated WL: [Passenger2] [Passenger3]
 *   Positions:  WL/1         WL/2         ← Positions renumbered!
 * 
 * LINEAR QUEUE vs CIRCULAR QUEUE:
 * ──────────────────────────────
 * Linear Queue (used here):
 *   - front and rear only move forward
 *   - After dequeue, we could "compact" by shifting all elements
 *   - Or we rebuild from scratch on each dequeue
 * 
 * For simplicity with small capacity (10), we use a linear approach:
 *   - After dequeue at front, shift all remaining elements forward
 *   - This keeps positions clean and easy to track
 *   - O(count) operation, acceptable for count ≤ 10
 * 
 * ============================================================================
 */

#ifndef WAITLIST_MANAGER_H
#define WAITLIST_MANAGER_H

#include "passenger.h"
#include <iostream>

// ============================================================================
// CLASS: WaitlistManager
// ============================================================================
/*
 * WaitlistManager implements a LinearQueue for waiting list passengers.
 * 
 * Capacity: Fixed 10 passengers (per railway policy)
 * 
 * Key operations:
 * - enqueue(): Add WL passenger to rear (O(1))
 * - dequeue(): Remove WL passenger from front (O(count) due to shift)
 * - updateWLPositions(): Renumber all positions (O(count))
 * - printWaitlist(): Display all WL passengers
 */
class WaitlistManager {
private:
    /*
     * Fixed capacity array to store WL passengers.
     * Using pointers to avoid copying Passenger objects.
     * nullptr indicates empty slot.
     */
    Passenger* queue[10];

    /*
     * front: Index pointing to first passenger in queue
     * rear: Index pointing to last passenger in queue
     * count: Current number of passengers in WL
     * capacity: Fixed size (10)
     * 
     * For linear queue:
     *   - Initially: front=0, rear=-1, count=0
     *   - After enqueue: rear++, queue[rear] = passenger
     *   - After dequeue: remove queue[front], shift all forward
     */
    int front;
    int rear;
    int count;
    static const int capacity = 10;

    /*
     * Helper method: Shift all elements forward after dequeue
     * Removes the first element and shifts remaining elements to position 0.
     * 
     * This is called during dequeue to keep the array clean.
     * Time complexity: O(count)
     */
    void shiftElementsForward();

public:
    /*
     * Constructor: Initialize empty linear queue
     * All slots set to nullptr, front/rear initialized, count set to 0.
     * Time complexity: O(capacity) = O(10) = O(1)
     */
    WaitlistManager();

    /*
     * Check if WL is completely full (10 passengers)
     * Returns: true if count == capacity
     * Time complexity: O(1)
     */
    bool isFull() const;

    /*
     * Check if WL is empty (0 passengers)
     * Returns: true if count == 0
     * Time complexity: O(1)
     */
    bool isEmpty() const;

    /*
     * Enqueue a passenger into WL
     * 
     * Algorithm:
     *   1. Check if full - return false if so
     *   2. Place passenger: queue[rear + 1] = &p
     *   3. Increment rear
     *   4. Set passenger status: p.status = WAITLIST
     *   5. Set passenger wlPosition: p.wlPosition = count (0-based index)
     *   6. Increment count
     *   7. Return true
     * 
     * Time complexity: O(1)
     * Returns: true if successfully added, false if full
     */
    bool enqueue(Passenger& p);

    /*
     * Dequeue a passenger from WL (for promotion to RAC)
     * 
     * Algorithm:
     *   1. Check if empty - return nullptr if so
     *   2. Get passenger: Passenger* p = queue[0]
     *   3. Shift all elements forward
     *   4. Decrement rear and count
     *   5. Update remaining passengers' wlPositions
     *   6. Return p
     * 
     * Time complexity: O(count) due to shifting and position updates
     * Returns: Pointer to dequeued passenger, or nullptr if empty
     */
    Passenger* dequeue();

    /*
     * Update WL positions for all remaining passengers
     * 
     * Called after any dequeue to renumber positions WL/1, WL/2, ...
     * 
     * Algorithm:
     *   for i = 0 to count-1:
     *       queue[i]->wlPosition = i
     * 
     * Time complexity: O(count)
     */
    void updateWLPositions();

    /*
     * Print all WL passengers with their positions
     * Shows queue in order: WL/1, WL/2, ..., WL/count
     * 
     * Time complexity: O(count)
     */
    void printWaitlist() const;

    /*
     * Get current count of WL passengers
     * Returns: count (0 to 10)
     * Time complexity: O(1)
     */
    int getCount() const;

    /*
     * Get capacity of WL
     * Returns: capacity (always 10)
     * Time complexity: O(1)
     */
    int getCapacity() const;

    /*
     * Destructor: Clean up (no dynamic allocation, so minimal cleanup)
     * Time complexity: O(1)
     */
    ~WaitlistManager();

    /*
     * Remove a passenger by their WL position (0-based).
     * Used when a WL passenger cancels (not a front-dequeue).
     *
     * Algorithm:
     *   1. Shift elements after position forward by one
     *   2. Clear last slot, decrement count and rear
     *   3. Call updateWLPositions() to renumber
     *
     * Time complexity: O(count) — acceptable since count <= 10
     * Returns: true if removed, false if position invalid
     */
    bool removeByPosition(int position);

    /*
     * Get all passengers array
     * Returns: Pointer to the internal queue array
     * Time complexity: O(1)
     */
    Passenger** getPassengers() const;

    /*
     * Get passenger at specific WL index
     * Returns: Pointer to passenger at index, or nullptr if empty slot
     * Time complexity: O(1)
     */
    Passenger* getPassengerByIndex(int index) const;
};

#endif // WAITLIST_MANAGER_H

