#ifndef CONFIRMED_LIST_H
#define CONFIRMED_LIST_H

#include "berth.h"

struct BerthNode {
    Berth berth;
    BerthNode* prev = nullptr;
    BerthNode* next = nullptr;
};

// The coach as a doubly linked list, one node per berth, in berth order.
//
// 40 berths: 1-8 lower, 9-16 middle, 17-24 upper, 25-32 lower, 33-40 side lower.
// Side lower berths are kept out of confirmed booking because RAC passengers
// share them, which leaves 32 bookable berths.
class ConfirmedList {
public:
    explicit ConfirmedList(int totalBerths = 40);
    ~ConfirmedList();
    ConfirmedList(const ConfirmedList&) = delete;
    ConfirmedList& operator=(const ConfirmedList&) = delete;

    // First free berth of the wanted type, else the first free berth of any
    // type. Returns nullptr when the coach is full. O(n).
    Berth* assign(Passenger& p, BerthType wanted);

    // Give one particular berth to a passenger, if it is free. O(n).
    Berth* assignNumber(Passenger& p, int berthNumber);

    bool release(int berthNumber);

    bool hasFree(BerthType type) const;
    const Berth* find(int berthNumber) const;
    const BerthNode* first() const { return head; }

    int capacity() const { return bookable; }
    int occupied() const { return taken; }
    int available() const { return bookable - taken; }

private:
    static BerthType typeOf(int berthNumber);
    BerthNode* findNode(int berthNumber) const;
    BerthNode* findFree(const BerthType* wanted) const;
    Berth* occupy(BerthNode* node, Passenger& p);

    BerthNode* head = nullptr;
    BerthNode* tail = nullptr;
    int bookable = 0;
    int taken = 0;
};

#endif
