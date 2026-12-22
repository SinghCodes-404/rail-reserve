#include "cli.h"
#include <cctype>
#include <iostream>

namespace {

// Asks until `valid` accepts the answer. Returns false at end of input.
template <typename Valid>
bool ask(const std::string& question, std::string& answer, Valid valid) {
    while (true) {
        std::cout << question;
        if (!std::getline(std::cin, answer)) return false;
        if (valid(answer)) return true;
        std::cout << "  Not a valid answer, try again.\n";
    }
}

std::string upper(std::string s) {
    for (char& c : s) c = static_cast<char>(std::toupper(static_cast<unsigned char>(c)));
    return s;
}

std::string describe(const BookingEngine& engine, const Passenger& p) {
    std::string place;
    switch (p.status) {
        case PassengerStatus::CONFIRMED:
            place = "berth " + std::to_string(p.berthNumber) + " " +
                    toString(engine.berths().find(p.berthNumber)->type);
            break;
        case PassengerStatus::RAC:
            place = "RAC " + std::to_string(engine.rac().positionOf(p));
            break;
        case PassengerStatus::WAITLIST:
            place = "WL " + std::to_string(p.wlPosition + 1);
            break;
    }
    return p.pnr + "  " + p.name + "  " + place;
}

void printSummary(const BookingEngine& engine) {
    std::cout << "Berths " << engine.berths().occupied() << "/" << engine.berths().capacity()
              << "   RAC " << engine.rac().size() << "/" << RACManager::CAPACITY
              << "   Waiting list " << engine.waitlist().size() << "/"
              << WaitlistManager::CAPACITY << "\n";
}

void book(BookingEngine& engine) {
    std::string name, age, gender, preference;
    auto validAge = [](const std::string& s) {
        return !s.empty() && s.size() <= 3 &&
               s.find_first_not_of("0123456789") == std::string::npos &&
               std::stoi(s) >= 1 && std::stoi(s) <= 120;
    };
    if (!ask("Name: ", name, [](const std::string& s) { return !s.empty(); })) return;
    if (!ask("Age: ", age, validAge)) return;
    if (!ask("Gender (M/F): ", gender, [](const std::string& s) {
            return upper(s) == "M" || upper(s) == "F"; })) return;
    if (!ask("Preference (LOWER/MIDDLE/UPPER): ", preference, [](const std::string& s) {
            return upper(s) == "LOWER" || upper(s) == "MIDDLE" || upper(s) == "UPPER"; })) return;

    const Passenger* p = engine.book(name, std::stoi(age), upper(gender)[0], upper(preference));
    std::cout << (p ? "Booked: " + describe(engine, *p) : "The train is full.") << "\n";
}

void cancel(BookingEngine& engine, const std::string& pnr) {
    CancelResult result = engine.cancel(pnr);
    if (!result.found) {
        std::cout << "PNR not found.\n";
        return;
    }
    std::cout << "Cancelled " << pnr << ".\n";
    for (const Promotion& move : result.promotions) {
        std::cout << "  " << toString(move.from) << " -> " << toString(move.to) << ": "
                  << describe(engine, *move.passenger) << "\n";
    }
}

void printChart(const BookingEngine& engine) {
    for (const BerthNode* node = engine.berths().first(); node != nullptr; node = node->next) {
        const Berth& berth = node->berth;
        if (berth.type == BerthType::SIDE_LOWER) continue;
        if (berth.isFree()) {
            std::cout << "  berth " << berth.number << " " << toString(berth.type) << "  free\n";
        } else {
            std::cout << "  " << describe(engine, *berth.occupant) << "\n";
        }
    }
    for (int i = 0; i < engine.rac().size(); ++i)
        std::cout << "  " << describe(engine, *engine.rac().at(i)) << "\n";
    for (int i = 0; i < engine.waitlist().size(); ++i)
        std::cout << "  " << describe(engine, *engine.waitlist().at(i)) << "\n";
    printSummary(engine);
}

// Fills the train, then cancels the first ticket to show the promotion chain.
void demo(BookingEngine& engine) {
    engine.reset();
    const char* preferences[] = {"LOWER", "MIDDLE", "UPPER"};
    std::string firstPNR;
    for (int i = 1; i <= 55; ++i) {
        const Passenger* p = engine.book("Passenger " + std::to_string(i), 30, 'M', preferences[i % 3]);
        if (i == 1) firstPNR = p->pnr;
    }
    std::cout << "Booked 55 passengers.\n";
    printSummary(engine);
    cancel(engine, firstPNR);
    printSummary(engine);
}

}  // namespace

void runCLI(BookingEngine& engine) {
    std::string choice, pnr;
    auto any = [](const std::string&) { return true; };
    const std::string menu =
        "\n1 Book   2 Cancel   3 PNR status   4 Chart   5 Demo (replaces all bookings)   0 Exit\n> ";

    while (ask(menu, choice, any) && choice != "0") {
        if (choice == "1") {
            book(engine);
        } else if (choice == "2") {
            if (ask("PNR: ", pnr, any)) cancel(engine, pnr);
        } else if (choice == "3") {
            if (!ask("PNR: ", pnr, any)) break;
            const Passenger* p = engine.find(pnr);
            std::cout << (p ? describe(engine, *p) : "PNR not found.") << "\n";
        } else if (choice == "4") {
            printChart(engine);
        } else if (choice == "5") {
            demo(engine);
        } else {
            std::cout << "Choose 0 to 5.\n";
        }
    }
}
