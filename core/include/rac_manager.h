#ifndef RAC_MANAGER_H
#define RAC_MANAGER_H

#include "passenger.h"
#include <iostream>

class RACManager {
private:

    Passenger* queue[18];

    int front;
    int rear;
    int count;
    static const int capacity = 18;

public:

    RACManager();

    bool isFull() const;

    bool isEmpty() const;

    bool enqueue(Passenger& p);

    Passenger* dequeue();

    Passenger* peekFront() const;

    void printRAC() const;

    int getCount() const;

    int getCapacity() const;

    ~RACManager();

    bool removeBySlot(int slot);

    Passenger** getPassengers() const;

    Passenger* getPassengerByIndex(int index) const;
};

#endif
