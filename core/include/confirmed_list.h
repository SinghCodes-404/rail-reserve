#ifndef CONFIRMED_LIST_H
#define CONFIRMED_LIST_H

#include "berth.h"
#include <iostream>

struct Node {
    Berth data;
    Node* prev;
    Node* next;

    Node(int berthNum, BerthType type)
        : data(berthNum, type), prev(nullptr), next(nullptr) {}
};

class ConfirmedList {
private:
    Node* head;
    Node* tail;
    int totalBerths;
    int occupiedBerths;
    int confirmedCapacity;

    BerthType getBerthType(int berthNumber) const;

    Node* findBerthByPreference(BerthType preference);

    Node* findFirstAvailable();

    Node* findBerthByNumber(int berthNumber);

public:

    ConfirmedList(int totalBerths = 40);

    ~ConfirmedList();

    bool hasAvailability() const;

    Berth* assignBerth(Passenger& p);

    bool releaseBerth(int berthNumber);

    void printChart() const;

    int getAvailableCount() const;

    int getOccupiedCount() const;

    int getTotalBerths() const;
    int getRawTotalBerths() const;

    Passenger* getPassenger(int berthNumber);

    Berth* assignBerth(int berthNumber, Passenger& p);
};
#endif
