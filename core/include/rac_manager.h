#ifndef RAC_MANAGER_H
#define RAC_MANAGER_H

#include "passenger.h"

// RAC (Reservation Against Cancellation) as a circular queue on a fixed array.
//
// `front` moves forward on every dequeue and wraps with modulo, so nothing is
// shifted. That means a slot number is not a place in line: use at(i) or
// positionOf() to get the order in which people will be confirmed.
class RACManager {
public:
    static constexpr int CAPACITY = 18;

    bool enqueue(Passenger& p);    // O(1)
    Passenger* dequeue();          // O(1)
    bool remove(int slot);         // O(n), closes the gap behind the slot

    Passenger* at(int i) const;                 // i-th in line, 0 is next
    int positionOf(const Passenger& p) const;   // 1-based place in line

    int size() const { return count; }
    bool isEmpty() const { return count == 0; }
    bool isFull() const { return count == CAPACITY; }

private:
    int slotAt(int i) const { return (front + i) % CAPACITY; }

    Passenger* queue[CAPACITY] = {};
    int front = 0;
    int count = 0;
};

#endif
