/*
 * ============================================================================
 * FILE: rac_manager.h
 * DESCRIPTION: CircularQueue implementation for RAC (Reservation Against Cancellation)
 * 
 * WHY CIRCULARQUEUE FOR RAC:
 * ───────────────────────────
 * RAC is a bounded resource. When passengers are promoted out of the front,
 * new ones can fill from the rear — circular queue models this rolling window perfectly.
 * 
 * Key advantages:
 * - Fixed capacity: exactly 18 slots (9 SIDE_LOWER berths × 2 passengers per berth)
 * - Efficient queue ops: enqueue/dequeue in O(1) constant time
 * - Natural rotation: rear wraps around to fill freed front slots
 * - No resizing overhead: array is pre-allocated, no dynamic allocation
 * - FIFO order: RAC slots are filled in booking order, promoted in booking order
 * 
 * REAL RAC LAYOUT:
 * ───────────────
 * In Indian Railways, RAC (Reservation Against Cancellation) means:
 * - Passenger gets a SIDE_LOWER berth shared with another RAC passenger
 * - If a confirmed passenger cancels, RAC passenger gets full berth
 * - Berths 33-40 are SIDE_LOWER (8 berths × 2 = 16 slots typical)
 * - We model 9 berths = 18 slots for flexibility
 * 
 * CIRCULAR QUEUE MECHANICS:
 * ───────────────────────
 * Layout: [0] [1] [2] ... [17] (wraps back to 0)
 * 
 * Enqueue (add to rear):
 *   rear = (rear + 1) % capacity
 *   queue[rear] = new_passenger
 * 
 * Dequeue (remove from front):
 *   passenger = queue[front]
 *   front = (front + 1) % capacity
 * 
 * Example with capacity=4 (simplified):
 *   Initial:  front=0, rear=-1 (empty)
 *   Enqueue A: rear=(0)%4=0, queue[0]=A, rear=0, count=1
 *   Enqueue B: rear=(1)%4=1, queue[1]=B, rear=1, count=2
 *   Dequeue:   passenger=queue[0], front=(1)%4=1, count=1
 *   Enqueue C: rear=(2)%4=2, queue[2]=C, rear=2, count=2
 *   Dequeue:   passenger=queue[1], front=(2)%4=2, count=1
 *   
 *   Notice how front/rear "rotate" - this is the circular nature!
 * 
 * ============================================================================
 */

#ifndef RAC_MANAGER_H
#define RAC_MANAGER_H

#include "passenger.h"
#include <iostream>

// ============================================================================
// CLASS: RACManager
// ============================================================================
/*
 * RACManager implements a CircularQueue for RAC passengers.
 * 
 * Capacity: Fixed 18 slots (9 SIDE_LOWER berths × 2 passengers each)
 * 
 * Key operations:
 * - enqueue(): Add RAC passenger to rear (O(1))
 * - dequeue(): Remove RAC passenger from front for promotion (O(1))
 * - peekFront(): View front without removing (O(1))
 * - printRAC(): Display all RAC passengers with slot numbers
 */
class RACManager {
private:
    /*
     * Fixed capacity array to store RAC passengers.
     * Using pointers to avoid copying Passenger objects.
     * nullptr indicates empty slot.
     */
    Passenger* queue[18];

    /*
     * front: Index pointing to first passenger in queue
     * rear: Index pointing to last passenger in queue
     * count: Current number of passengers in RAC
     * capacity: Fixed size (18)
     * 
     * For circular queue:
     *   - front advances with dequeue: front = (front + 1) % capacity
     *   - rear advances with enqueue: rear = (rear + 1) % capacity
     *   - queue is full when: count == capacity
     *   - queue is empty when: count == 0
     */
    int front;
    int rear;
    int count;
    static const int capacity = 18;

public:
    /*
     * Constructor: Initialize empty circular queue
     * All slots set to nullptr, front/rear at 0, count at 0.
     * Time complexity: O(capacity) = O(18) = O(1)
     */
    RACManager();

    /*
     * Check if RAC is completely full (18 passengers)
     * Returns: true if count == capacity
     * Time complexity: O(1)
     */
    bool isFull() const;

    /*
     * Check if RAC is empty (0 passengers)
     * Returns: true if count == 0
     * Time complexity: O(1)
     */
    bool isEmpty() const;

    /*
     * Enqueue a passenger into RAC
     * 
     * Algorithm:
     *   1. Check if full - return false if so
     *   2. Advance rear: rear = (rear + 1) % capacity
     *   3. Set queue[rear] = &p
     *   4. Set passenger status: p.status = RAC
     *   5. Set passenger racSlot: p.racSlot = rear
     *   6. Increment count
     *   7. Return true
     * 
     * Time complexity: O(1)
     * Returns: true if successfully added, false if full
     */
    bool enqueue(Passenger& p);

    /*
     * Dequeue a passenger from RAC (for promotion to confirmed)
     * 
     * Algorithm:
     *   1. Check if empty - return nullptr if so
     *   2. Get passenger: Passenger* p = queue[front]
     *   3. Clear slot: queue[front] = nullptr
     *   4. Advance front: front = (front + 1) % capacity
     *   5. Decrement count
     *   6. Return p
     * 
     * Time complexity: O(1)
     * Returns: Pointer to dequeued passenger, or nullptr if empty
     */
    Passenger* dequeue();

    /*
     * Peek at front passenger without removing
     * 
     * Returns: Pointer to front passenger, or nullptr if empty
     * Time complexity: O(1)
     */
    Passenger* peekFront() const;

    /*
     * Print all RAC passengers with their slot numbers
     * Shows queue state in circular order: front to rear
     * 
     * Traversal: Iterate from front through count elements
     *   for i in 0..count-1:
     *     slot = (front + i) % capacity
     *     print queue[slot]
     * 
     * Time complexity: O(count)
     */
    void printRAC() const;

    /*
     * Get current count of RAC passengers
     * Returns: count (0 to 18)
     * Time complexity: O(1)
     */
    int getCount() const;

    /*
     * Get capacity of RAC
     * Returns: capacity (always 18)
     * Time complexity: O(1)
     */
    int getCapacity() const;

    /*
     * Destructor: Clean up (no dynamic allocation, so minimal cleanup)
     * Time complexity: O(1)
     */
    ~RACManager();

    /*
     * Remove a passenger by their RAC slot index.
     * Used when an RAC passenger cancels (not a front-dequeue).
     *
     * Algorithm:
     *   1. Find the passenger's position in circular order
     *   2. Shift subsequent entries forward to fill the gap
     *   3. Update racSlot on all remaining passengers
     *   4. Decrement count, adjust rear
     *
     * Time complexity: O(count) — acceptable since count <= 18
     * Returns: true if removed, false if slot not found/empty
     */
    bool removeBySlot(int slot);

    /*
     * Get all passengers array
     * Returns: Pointer to the internal queue array
     * Time complexity: O(1)
     */
    Passenger** getPassengers() const;

    /*
     * Get passenger at specific RAC index
     * Returns: Pointer to passenger at index, or nullptr if empty slot
     * Time complexity: O(1)
     */
    Passenger* getPassengerByIndex(int index) const;
};

#endif // RAC_MANAGER_H

