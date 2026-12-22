#ifndef WAITLIST_MANAGER_H
#define WAITLIST_MANAGER_H

#include "passenger.h"
#include <iostream>

class WaitlistManager {
private:

    Passenger* queue[10];

    int front;
    int rear;
    int count;
    static const int capacity = 10;

    void shiftElementsForward();

public:

    WaitlistManager();

    bool isFull() const;

    bool isEmpty() const;

    bool enqueue(Passenger& p);

    Passenger* dequeue();

    void updateWLPositions();

    void printWaitlist() const;

    int getCount() const;

    int getCapacity() const;

    ~WaitlistManager();

    bool removeByPosition(int position);

    Passenger** getPassengers() const;

    Passenger* getPassengerByIndex(int index) const;
};

#endif
