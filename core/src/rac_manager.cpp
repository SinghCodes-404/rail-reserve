#include "rac_manager.h"

bool RACManager::enqueue(Passenger& p) {
    if (isFull()) return false;
    int slot = slotAt(count);
    queue[slot] = &p;
    count++;
    p.status = PassengerStatus::RAC;
    p.racSlot = slot;
    return true;
}

Passenger* RACManager::dequeue() {
    if (isEmpty()) return nullptr;
    Passenger* p = queue[front];
    queue[front] = nullptr;
    front = slotAt(1);
    count--;
    return p;
}

bool RACManager::remove(int slot) {
    if (slot < 0 || slot >= CAPACITY || queue[slot] == nullptr) return false;

    // Everyone behind the removed passenger moves up by one.
    int i = (slot - front + CAPACITY) % CAPACITY;
    for (; i < count - 1; ++i) {
        queue[slotAt(i)] = queue[slotAt(i + 1)];
        queue[slotAt(i)]->racSlot = slotAt(i);
    }
    queue[slotAt(count - 1)] = nullptr;
    count--;
    return true;
}

Passenger* RACManager::at(int i) const {
    return i >= 0 && i < count ? queue[slotAt(i)] : nullptr;
}

int RACManager::positionOf(const Passenger& p) const {
    return (p.racSlot - front + CAPACITY) % CAPACITY + 1;
}
