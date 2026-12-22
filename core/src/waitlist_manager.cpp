#include "../include/waitlist_manager.h"

WaitlistManager::WaitlistManager()
    : front(0), rear(-1), count(0) {
    for (int i = 0; i < capacity; ++i) {
        queue[i] = nullptr;
    }

    std::cerr << "[WaitlistManager] Initialized with 10 WL slots" << std::endl;
}

WaitlistManager::~WaitlistManager() {
    std::cerr << "[WaitlistManager] Destructor: WL queue cleaned" << std::endl;
}

bool WaitlistManager::isFull() const {
    return count == capacity;
}

bool WaitlistManager::isEmpty() const {
    return count == 0;
}

void WaitlistManager::shiftElementsForward() {
    for (int i = 0; i < count - 1; ++i) {
        queue[i] = queue[i + 1];
    }

    queue[count - 1] = nullptr;

    rear--;
}

bool WaitlistManager::enqueue(Passenger& p) {
    if (isFull()) {
        std::cerr << "[WaitlistManager] ERROR: WL is FULL (10/10)" << std::endl;
        return false;
    }

    rear++;

    queue[rear] = &p;

    p.status = PassengerStatus::WAITLIST;
    p.wlPosition = count;

    count++;

    std::cerr << "[WaitlistManager] Enqueued " << p.name << " to WL Position #"
              << (p.wlPosition + 1) << " (WL: " << count << "/10)" << std::endl;

    return true;
}

Passenger* WaitlistManager::dequeue() {
    if (isEmpty()) {
        std::cerr << "[WaitlistManager] ERROR: WL queue is EMPTY" << std::endl;
        return nullptr;
    }

    Passenger* p = queue[0];

    shiftElementsForward();

    count--;

    updateWLPositions();

    std::cerr << "[WaitlistManager] Dequeued " << p->name << " from WL"
              << " (WL: " << count << "/10)" << std::endl;

    return p;
}

void WaitlistManager::updateWLPositions() {
    for (int i = 0; i < count; ++i) {
        if (queue[i]) {
            queue[i]->wlPosition = i;
        }
    }
}

void WaitlistManager::printWaitlist() const {
    std::cout << "\n";
    std::cout << "╔════════════════════════════════════════════════════════════╗" << std::endl;
    std::cout << "║                  WAITING LIST (LINEAR QUEUE)               ║" << std::endl;
    std::cout << "╚════════════════════════════════════════════════════════════╝" << std::endl;
    std::cout << std::endl;

    if (isEmpty()) {
        std::cout << "Waiting List is EMPTY" << std::endl;
        std::cout << std::endl;
        return;
    }

    std::cout << "WL Status: " << count << "/" << capacity << " passengers" << std::endl;
    std::cout << std::endl;

    for (int i = 0; i < count; ++i) {
        std::cout << "WL/#" << (i + 1) << " (Position " << (i + 1) << "/"
                  << count << "): ";

        if (queue[i]) {
            std::cout << queue[i]->name << " (PNR: "
                      << queue[i]->pnr << ", Age: " << queue[i]->age << ")";

            if (i == 0) {
                std::cout << " ← FRONT (next to promote to RAC)";
            }
        }

        std::cout << std::endl;
    }

    std::cout << std::endl;
}

bool WaitlistManager::removeByPosition(int position) {
    if (isEmpty()) {
        std::cerr << "[WaitlistManager] ERROR: Cannot remove from empty WL queue" << std::endl;
        return false;
    }

    if (position < 0 || position >= count) {
        std::cerr << "[WaitlistManager] ERROR: Invalid position " << position << std::endl;
        return false;
    }

    std::cerr << "[WaitlistManager] Removing passenger at WL Position #"
              << (position + 1) << std::endl;

    for (int i = position; i < count - 1; ++i) {
        queue[i] = queue[i + 1];
    }

    queue[count - 1] = nullptr;

    count--;
    rear--;

    updateWLPositions();

    std::cerr << "[WaitlistManager] Removed. WL now: " << count << "/10" << std::endl;
    return true;
}

int WaitlistManager::getCount() const {
    return count;
}

int WaitlistManager::getCapacity() const {
    return capacity;
}

Passenger** WaitlistManager::getPassengers() const {
    return const_cast<Passenger**>(queue);
}

Passenger* WaitlistManager::getPassengerByIndex(int index) const {
    if (index < 0 || index >= capacity) {
        return nullptr;
    }
    return queue[index];
}
