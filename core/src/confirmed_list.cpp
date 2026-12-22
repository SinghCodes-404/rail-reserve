#include "confirmed_list.h"

ConfirmedList::ConfirmedList(int totalBerths) {
    for (int number = 1; number <= totalBerths; ++number) {
        BerthNode* node = new BerthNode{Berth{number, typeOf(number)}};
        if (head == nullptr) {
            head = node;
        } else {
            tail->next = node;
            node->prev = tail;
        }
        tail = node;
        if (node->berth.type != BerthType::SIDE_LOWER) bookable++;
    }
}

ConfirmedList::~ConfirmedList() {
    while (head != nullptr) {
        BerthNode* next = head->next;
        delete head;
        head = next;
    }
}

BerthType ConfirmedList::typeOf(int berthNumber) {
    if (berthNumber <= 8) return BerthType::LOWER;
    if (berthNumber <= 16) return BerthType::MIDDLE;
    if (berthNumber <= 24) return BerthType::UPPER;
    if (berthNumber <= 32) return BerthType::LOWER;
    return BerthType::SIDE_LOWER;
}

BerthNode* ConfirmedList::findNode(int berthNumber) const {
    for (BerthNode* node = head; node != nullptr; node = node->next) {
        if (node->berth.number == berthNumber) return node;
    }
    return nullptr;
}

// Pass nullptr to accept any bookable type.
BerthNode* ConfirmedList::findFree(const BerthType* wanted) const {
    for (BerthNode* node = head; node != nullptr; node = node->next) {
        const Berth& berth = node->berth;
        if (berth.type == BerthType::SIDE_LOWER || !berth.isFree()) continue;
        if (wanted == nullptr || berth.type == *wanted) return node;
    }
    return nullptr;
}

Berth* ConfirmedList::occupy(BerthNode* node, Passenger& p) {
    node->berth.occupant = &p;
    p.status = PassengerStatus::CONFIRMED;
    p.berthNumber = node->berth.number;
    taken++;
    return &node->berth;
}

Berth* ConfirmedList::assign(Passenger& p, BerthType wanted) {
    BerthNode* node = findFree(&wanted);
    if (node == nullptr) node = findFree(nullptr);
    return node == nullptr ? nullptr : occupy(node, p);
}

Berth* ConfirmedList::assignNumber(Passenger& p, int berthNumber) {
    BerthNode* node = findNode(berthNumber);
    if (node == nullptr || !node->berth.isFree()) return nullptr;
    if (node->berth.type == BerthType::SIDE_LOWER) return nullptr;
    return occupy(node, p);
}

bool ConfirmedList::release(int berthNumber) {
    BerthNode* node = findNode(berthNumber);
    if (node == nullptr || node->berth.isFree()) return false;
    node->berth.occupant = nullptr;
    taken--;
    return true;
}

bool ConfirmedList::hasFree(BerthType type) const {
    return findFree(&type) != nullptr;
}

const Berth* ConfirmedList::find(int berthNumber) const {
    BerthNode* node = findNode(berthNumber);
    return node == nullptr ? nullptr : &node->berth;
}
