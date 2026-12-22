#include "../include/confirmed_list.h"

BerthType ConfirmedList::getBerthType(int berthNumber) const {
    if (berthNumber >= 1 && berthNumber <= 8) {
        return BerthType::LOWER;
    } else if (berthNumber >= 9 && berthNumber <= 16) {
        return BerthType::MIDDLE;
    } else if (berthNumber >= 17 && berthNumber <= 24) {
        return BerthType::UPPER;
    } else if (berthNumber >= 25 && berthNumber <= 32) {
        return BerthType::LOWER;
    } else if (berthNumber >= 33 && berthNumber <= 40) {
        return BerthType::SIDE_LOWER;
    }
    return BerthType::LOWER;
}

Node* ConfirmedList::findBerthByPreference(BerthType preference) {
    Node* current = head;

    while (current != nullptr) {
        if (current->data.type == BerthType::SIDE_LOWER) {
            current = current->next;
            continue;
        }

        if (current->data.type == preference && !current->data.isOccupied) {
            return current;
        }

        current = current->next;
    }

    return nullptr;
}

Node* ConfirmedList::findFirstAvailable() {
    Node* current = head;

    while (current != nullptr) {
        if (current->data.type == BerthType::SIDE_LOWER) {
            current = current->next;
            continue;
        }

        if (!current->data.isOccupied) {
            return current;
        }
        current = current->next;
    }

    return nullptr;
}

Node* ConfirmedList::findBerthByNumber(int berthNumber) {
    Node* current = head;

    while (current != nullptr) {
        if (current->data.berthNumber == berthNumber) {
            return current;
        }
        current = current->next;
    }

    return nullptr;
}

ConfirmedList::ConfirmedList(int total)
    : head(nullptr), tail(nullptr), totalBerths(total), occupiedBerths(0), confirmedCapacity(0) {
    for (int i = 1; i <= totalBerths; ++i) {
        Node* newNode = new Node(i, getBerthType(i));

        if (head == nullptr) {
            head = newNode;
            tail = newNode;
        } else {
            tail->next = newNode;
            newNode->prev = tail;
            newNode->next = nullptr;
            tail = newNode;
        }

        if (getBerthType(i) != BerthType::SIDE_LOWER) {
            confirmedCapacity++;
        }
    }

    std::cerr << "[ConfirmedList] Initialized with " << totalBerths
              << " berths (" << confirmedCapacity << " confirmed, "
              << (totalBerths - confirmedCapacity) << " SIDE_LOWER/RAC)" << std::endl;
}

ConfirmedList::~ConfirmedList() {
    Node* current = head;

    while (current != nullptr) {
        Node* nextNode = current->next;

        delete current;

        current = nextNode;
    }

    head = nullptr;
    tail = nullptr;
    std::cerr << "[ConfirmedList] Destructor: freed all nodes" << std::endl;
}

bool ConfirmedList::hasAvailability() const {
    return getAvailableCount() > 0;
}

Berth* ConfirmedList::assignBerth(Passenger& p) {
    BerthType prefType;
    if (p.preference == "LOWER") {
        prefType = BerthType::LOWER;
    } else if (p.preference == "MIDDLE") {
        prefType = BerthType::MIDDLE;
    } else if (p.preference == "UPPER") {
        prefType = BerthType::UPPER;
    } else {
        prefType = BerthType::LOWER;
    }

    Node* assignedNode = findBerthByPreference(prefType);

    if (assignedNode == nullptr) {
        std::cerr << "[ConfirmedList] Preference (" << p.preference
                  << ") unavailable, finding any available berth..." << std::endl;
        assignedNode = findFirstAvailable();
    }

    if (assignedNode == nullptr) {
        std::cerr << "[ConfirmedList] ERROR: No berths available for "
                  << p.name << std::endl;
        return nullptr;
    }

    assignedNode->data.isOccupied = true;
    assignedNode->data.occupant = &p;

    p.berthNumber = assignedNode->data.berthNumber;
    p.status = PassengerStatus::CONFIRMED;

    occupiedBerths++;

    std::cerr << "[ConfirmedList] Assigned " << p.name << " to Berth #"
              << p.berthNumber << " (" << berthTypeToString(assignedNode->data.type)
              << ")" << std::endl;

    return &(assignedNode->data);
}

bool ConfirmedList::releaseBerth(int berthNumber) {
    Node* berthNode = findBerthByNumber(berthNumber);

    if (berthNode == nullptr) {
        std::cerr << "[ConfirmedList] ERROR: Berth #" << berthNumber
                  << " not found" << std::endl;
        return false;
    }

    if (!berthNode->data.isOccupied) {
        std::cerr << "[ConfirmedList] WARNING: Berth #" << berthNumber
                  << " is already empty" << std::endl;
        return false;
    }

    if (berthNode->data.occupant) {
        std::cerr << "[ConfirmedList] Released Berth #" << berthNumber
                  << " from " << berthNode->data.occupant->name << std::endl;
    }

    berthNode->data.isOccupied = false;
    berthNode->data.occupant = nullptr;
    occupiedBerths--;

    return true;
}

void ConfirmedList::printChart() const {
    std::cout << "\n";
    std::cout << "╔════════════════════════════════════════════════════════════╗" << std::endl;
    std::cout << "║                    TRAIN CHART (CONFIRMED BERTHS)          ║" << std::endl;
    std::cout << "╚════════════════════════════════════════════════════════════╝" << std::endl;
    std::cout << std::endl;

    Node* current = head;
    int count = 0;

    while (current != nullptr) {
        std::cout << "Berth #" << current->data.berthNumber << " ("
                  << berthTypeToString(current->data.type) << ") - ";

        if (current->data.isOccupied && current->data.occupant) {
            std::cout << "✓ OCCUPIED: " << current->data.occupant->name
                      << " (PNR: " << current->data.occupant->pnr << ")";
        } else {
            std::cout << "○ AVAILABLE";
        }

        std::cout << std::endl;

        current = current->next;
        count++;
    }

    std::cout << std::endl;
    std::cout << "Total: " << count << " berths | Occupied: " << occupiedBerths
              << " | Available: " << (totalBerths - occupiedBerths) << std::endl;
    std::cout << std::endl;
}

int ConfirmedList::getAvailableCount() const {
    return confirmedCapacity - occupiedBerths;
}

int ConfirmedList::getOccupiedCount() const {
    return occupiedBerths;
}

int ConfirmedList::getTotalBerths() const {
    return confirmedCapacity;
}

int ConfirmedList::getRawTotalBerths() const {
    return totalBerths;
}

Passenger* ConfirmedList::getPassenger(int berthNumber) {
    Node* berth = findBerthByNumber(berthNumber);
    if (berth != nullptr && berth->data.isOccupied) {
        return berth->data.occupant;
    }
    return nullptr;
}

Berth* ConfirmedList::assignBerth(int berthNumber, Passenger& p) {
    Node* berth = findBerthByNumber(berthNumber);
    if (berth == nullptr || berth->data.isOccupied) {
        return nullptr;
    }

    berth->data.occupant = &p;
    berth->data.isOccupied = true;
    occupiedBerths++;

    p.berthNumber = berthNumber;

    return &(berth->data);
}
