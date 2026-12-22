#ifndef WAITLIST_MANAGER_H
#define WAITLIST_MANAGER_H

#include "passenger.h"

// The waiting list as a linear queue on a fixed array. The front is always
// index 0, so leaving the queue shifts everyone up by one. That costs O(n), but
// n is at most 10 and each index is directly the passenger's WL number.
class WaitlistManager {
public:
    static constexpr int CAPACITY = 10;

    bool enqueue(Passenger& p);     // O(1)
    Passenger* dequeue();           // O(n)
    bool remove(int position);      // O(n), 0-based

    Passenger* at(int i) const;     // i-th in line, 0 is next

    int size() const { return count; }
    bool isEmpty() const { return count == 0; }
    bool isFull() const { return count == CAPACITY; }

private:
    Passenger* queue[CAPACITY] = {};
    int count = 0;
};

#endif
