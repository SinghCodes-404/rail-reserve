#include "waitlist_manager.h"

bool WaitlistManager::enqueue(Passenger& p) {
    if (isFull()) return false;
    queue[count] = &p;
    p.status = PassengerStatus::WAITLIST;
    p.wlPosition = count;
    count++;
    return true;
}

Passenger* WaitlistManager::dequeue() {
    Passenger* p = at(0);
    remove(0);
    return p;
}

bool WaitlistManager::remove(int position) {
    if (position < 0 || position >= count) return false;
    for (int i = position; i < count - 1; ++i) {
        queue[i] = queue[i + 1];
        queue[i]->wlPosition = i;
    }
    queue[count - 1] = nullptr;
    count--;
    return true;
}

Passenger* WaitlistManager::at(int i) const {
    return i >= 0 && i < count ? queue[i] : nullptr;
}
