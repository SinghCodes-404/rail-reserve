#include "../include/rac_manager.h"

RACManager::RACManager()
    : front(0), rear(-1), count(0) {
    for (int i = 0; i < capacity; ++i) {
        queue[i] = nullptr;
    }

    std::cerr << "[RACManager] Initialized with 18 RAC slots" << std::endl;
}

RACManager::~RACManager() {
    std::cerr << "[RACManager] Destructor: RAC queue cleaned" << std::endl;
}

bool RACManager::isFull() const {
    return count == capacity;
}

bool RACManager::isEmpty() const {
    return count == 0;
}

bool RACManager::enqueue(Passenger& p) {
    if (isFull()) {
        std::cerr << "[RACManager] ERROR: RAC queue is FULL (18/18)" << std::endl;
        return false;
    }

    rear = (rear + 1) % capacity;

    queue[rear] = &p;

    p.status = PassengerStatus::RAC;
    p.racSlot = rear;

    count++;

    std::cerr << "[RACManager] Enqueued " << p.name << " to RAC Slot #"
              << p.racSlot << " (RAC: " << count << "/18)" << std::endl;

    return true;
}

Passenger* RACManager::dequeue() {
    if (isEmpty()) {
        std::cerr << "[RACManager] ERROR: RAC queue is EMPTY" << std::endl;
        return nullptr;
    }

    Passenger* p = queue[front];

    queue[front] = nullptr;

    front = (front + 1) % capacity;

    count--;

    std::cerr << "[RACManager] Dequeued " << p->name << " from RAC Slot"
              << " (RAC: " << count << "/18)" << std::endl;

    return p;
}

Passenger* RACManager::peekFront() const {
    if (isEmpty()) {
        return nullptr;
    }
    return queue[front];
}

void RACManager::printRAC() const {
    std::cout << "\n";
    std::cout << "╔════════════════════════════════════════════════════════════╗" << std::endl;
    std::cout << "║                 RAC QUEUE (CIRCULAR QUEUE)                 ║" << std::endl;
    std::cout << "╚════════════════════════════════════════════════════════════╝" << std::endl;
    std::cout << std::endl;

    if (isEmpty()) {
        std::cout << "RAC Queue is EMPTY" << std::endl;
        std::cout << std::endl;
        return;
    }

    std::cout << "RAC Status: " << count << "/" << capacity << " slots filled" << std::endl;
    std::cout << std::endl;

    for (int i = 0; i < count; ++i) {
        int slot = (front + i) % capacity;

        std::cout << "Slot #" << slot << " (Position " << (i + 1) << "/"
                  << count << "): ";

        if (queue[slot]) {
            std::cout << queue[slot]->name << " (PNR: "
                      << queue[slot]->pnr << ")";

            if (i == 0) {
                std::cout << " ← FRONT (next to promote)";
            }
        }

        std::cout << std::endl;
    }

    std::cout << std::endl;
}

bool RACManager::removeBySlot(int slot) {
    if (isEmpty()) {
        std::cerr << "[RACManager] ERROR: Cannot remove from empty RAC queue" << std::endl;
        return false;
    }

    int targetIndex = -1;
    for (int i = 0; i < count; ++i) {
        int idx = (front + i) % capacity;
        if (idx == slot && queue[idx] != nullptr) {
            targetIndex = i;
            break;
        }
    }

    if (targetIndex == -1) {
        std::cerr << "[RACManager] ERROR: Slot #" << slot << " not found in RAC queue" << std::endl;
        return false;
    }

    std::cerr << "[RACManager] Removing passenger from RAC Slot #" << slot << std::endl;

    for (int i = targetIndex; i < count - 1; ++i) {
        int curr = (front + i) % capacity;
        int next = (front + i + 1) % capacity;
        queue[curr] = queue[next];
    }

    int lastSlot = (front + count - 1) % capacity;
    queue[lastSlot] = nullptr;

    rear = (count >= 2) ? (front + count - 2) % capacity : (front > 0 ? front - 1 : capacity - 1);
    count--;

    for (int i = 0; i < count; ++i) {
        int idx = (front + i) % capacity;
        if (queue[idx] != nullptr) {
            queue[idx]->racSlot = idx;
        }
    }

    std::cerr << "[RACManager] Removed. RAC now: " << count << "/18" << std::endl;
    return true;
}

int RACManager::getCount() const {
    return count;
}

int RACManager::getCapacity() const {
    return capacity;
}

Passenger** RACManager::getPassengers() const {
    return const_cast<Passenger**>(queue);
}

Passenger* RACManager::getPassengerByIndex(int index) const {
    if (index < 0 || index >= capacity) {
        return nullptr;
    }
    return queue[index];
}
