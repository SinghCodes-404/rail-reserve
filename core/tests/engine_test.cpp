// Plain test program, no framework. Run with `make test`.
#include "booking_engine.h"
#include "json_server.h"
#include <cstdio>
#include <iostream>
#include <set>

static int failures = 0;

#define CHECK(condition)                                                          \
    do {                                                                          \
        if (!(condition)) {                                                       \
            std::cout << "  FAILED line " << __LINE__ << ": " #condition << "\n"; \
            failures++;                                                           \
        }                                                                         \
    } while (0)

static const char* DATA_FILE = "build/test-bookings.dat";

// Books P1..Pn and returns their PNRs, so pnrs[0] is P1.
static std::vector<std::string> fill(BookingEngine& engine, int n) {
    std::vector<std::string> pnrs;
    for (int i = 1; i <= n; ++i) {
        const Passenger* p = engine.book("P" + std::to_string(i), 30, 'M', "LOWER");
        pnrs.push_back(p ? p->pnr : "");
    }
    return pnrs;
}

static std::vector<std::string> racNames(const BookingEngine& engine) {
    std::vector<std::string> names;
    for (int i = 0; i < engine.rac().size(); ++i) names.push_back(engine.rac().at(i)->name);
    return names;
}

static std::vector<std::string> waitlistNames(const BookingEngine& engine) {
    std::vector<std::string> names;
    for (int i = 0; i < engine.waitlist().size(); ++i) names.push_back(engine.waitlist().at(i)->name);
    return names;
}

// Rules that must hold after any sequence of bookings and cancellations.
static bool consistent(const BookingEngine& engine) {
    std::set<std::string> seen;
    int occupied = 0;
    for (const BerthNode* n = engine.berths().first(); n != nullptr; n = n->next) {
        if (n->next && n->next->prev != n) return false;
        if (n->berth.isFree()) continue;
        const Passenger* p = n->berth.occupant;
        if (n->berth.type == BerthType::SIDE_LOWER) return false;
        if (p->status != PassengerStatus::CONFIRMED || p->berthNumber != n->berth.number) return false;
        if (engine.find(p->pnr) != p || !seen.insert(p->pnr).second) return false;
        occupied++;
    }
    if (occupied != engine.berths().occupied()) return false;
    for (int i = 0; i < engine.rac().size(); ++i) {
        const Passenger* p = engine.rac().at(i);
        if (p->status != PassengerStatus::RAC || engine.rac().positionOf(*p) != i + 1) return false;
        if (engine.find(p->pnr) != p || !seen.insert(p->pnr).second) return false;
    }
    for (int i = 0; i < engine.waitlist().size(); ++i) {
        const Passenger* p = engine.waitlist().at(i);
        if (p->status != PassengerStatus::WAITLIST || p->wlPosition != i) return false;
        if (engine.find(p->pnr) != p || !seen.insert(p->pnr).second) return false;
    }
    // Nobody waits while a better place is free.
    if (engine.rac().size() > 0 && engine.berths().available() > 0) return false;
    if (engine.waitlist().size() > 0 && !engine.rac().isFull()) return false;
    return true;
}

static void booking_fills_berths_then_rac_then_waitlist() {
    BookingEngine engine;
    auto pnrs = fill(engine, 60);
    CHECK(engine.find(pnrs[31])->status == PassengerStatus::CONFIRMED);
    CHECK(engine.find(pnrs[32])->status == PassengerStatus::RAC);
    CHECK(engine.find(pnrs[49])->status == PassengerStatus::RAC);
    CHECK(engine.find(pnrs[50])->status == PassengerStatus::WAITLIST);
    CHECK(engine.find(pnrs[59])->wlPosition == 9);
    CHECK(engine.book("P61", 30, 'M', "LOWER") == nullptr);
    CHECK(consistent(engine));
}

static void preference_is_used_and_falls_back() {
    BookingEngine engine;
    CHECK(engine.book("A", 30, 'M', "UPPER")->berthNumber == 17);
    CHECK(engine.book("B", 30, 'M', "MIDDLE")->berthNumber == 9);
    for (int i = 0; i < 7; ++i) engine.book("U", 30, 'M', "UPPER");
    CHECK(engine.book("C", 30, 'M', "UPPER")->berthNumber == 1);  // no upper left
}

static void a_chosen_berth_is_given_if_free() {
    BookingEngine engine;
    CHECK(engine.book("Asha", 65, 'F', "LOWER", 20)->berthNumber == 20);
    CHECK(engine.book("Ravi", 30, 'M', "UPPER", 20)->berthNumber == 17);  // taken
    CHECK(engine.book("Side", 30, 'M', "UPPER", 33)->berthNumber == 18);  // not for sale
    fill(engine, 29);
    CHECK(engine.book("Late", 30, 'M', "UPPER", 20)->status == PassengerStatus::RAC);
    CHECK(consistent(engine));
}

static void women_and_seniors_get_lower_berths_first() {
    BookingEngine engine;
    CHECK(engine.book("Woman", 25, 'F', "UPPER")->berthNumber == 1);
    CHECK(engine.book("Senior", 60, 'M', "UPPER")->berthNumber == 2);
    CHECK(engine.book("Man", 59, 'M', "UPPER")->berthNumber == 17);
    fill(engine, 14);  // takes the rest of the lower berths
    const Passenger* late = engine.book("Late", 70, 'F', "UPPER");
    CHECK(late->berthNumber == 18);  // no lower left, so her own choice counts
    CHECK(late->preference == "UPPER");
}

static void cancelling_confirmed_runs_the_full_chain() {
    BookingEngine engine;
    auto pnrs = fill(engine, 53);  // 32 confirmed, 18 RAC, 3 waiting
    int freed = engine.find(pnrs[4])->berthNumber;

    CancelResult result = engine.cancel(pnrs[4]);

    CHECK(result.found);
    CHECK(result.promotions.size() == 2);
    CHECK(result.promotions[0].passenger->name == "P33");
    CHECK(result.promotions[0].to == PassengerStatus::CONFIRMED);
    CHECK(result.promotions[0].passenger->berthNumber == freed);
    CHECK(result.promotions[1].passenger->name == "P51");
    CHECK(result.promotions[1].to == PassengerStatus::RAC);
    CHECK(racNames(engine).front() == "P34");
    CHECK(racNames(engine).back() == "P51");
    CHECK((waitlistNames(engine) == std::vector<std::string>{"P52", "P53"}));
    CHECK(engine.find(pnrs[4]) == nullptr);
    CHECK(consistent(engine));
}

static void cancelling_rac_promotes_only_from_the_waitlist() {
    BookingEngine engine;
    auto pnrs = fill(engine, 52);
    CancelResult result = engine.cancel(pnrs[39]);  // P40, in the middle of RAC
    CHECK(result.promotions.size() == 1);
    CHECK(result.promotions[0].passenger->name == "P51");
    auto names = racNames(engine);
    CHECK(names[6] == "P39" && names[7] == "P41" && names.back() == "P51");
    CHECK(consistent(engine));
}

static void cancelling_waitlist_closes_the_gap() {
    BookingEngine engine;
    auto pnrs = fill(engine, 54);
    CHECK(engine.cancel(pnrs[51]).promotions.empty());
    CHECK((waitlistNames(engine) == std::vector<std::string>{"P51", "P53", "P54"}));
    CHECK(consistent(engine));
}

static void cancelling_with_empty_queues_frees_the_berth() {
    BookingEngine engine;
    auto pnrs = fill(engine, 3);
    CHECK(engine.cancel(pnrs[0]).promotions.empty());
    CHECK(engine.berths().available() == 30);
    CHECK(!engine.cancel(pnrs[0]).found);  // already gone
    CHECK(consistent(engine));
}

static void repeated_cancellations_promote_in_booking_order() {
    BookingEngine engine;
    auto pnrs = fill(engine, 60);
    // 28 cancellations empty both queues and wrap the circular array.
    for (int i = 0; i < 28; ++i) {
        CancelResult result = engine.cancel(pnrs[i]);
        CHECK(result.promotions[0].passenger->name == "P" + std::to_string(33 + i));
        CHECK(consistent(engine));
    }
    CHECK(engine.rac().isEmpty() && engine.waitlist().isEmpty());
    CHECK(engine.berths().available() == 0);
}

static void saving_and_loading_keeps_everyone_in_line() {
    BookingEngine before;
    auto pnrs = fill(before, 60);
    before.cancel(pnrs[0]);
    before.cancel(pnrs[1]);
    before.cancel(pnrs[2]);  // RAC front is now slot 3 and the array has wrapped
    before.book("Rao, \"AJ\" Ann", 30, 'F', "LOWER");
    CHECK(before.save(DATA_FILE));

    BookingEngine after;
    CHECK(after.load(DATA_FILE) == 58);
    CHECK(racNames(after) == racNames(before));
    CHECK(waitlistNames(after) == waitlistNames(before));
    CHECK(waitlistNames(after).back() == "Rao, \"AJ\" Ann");
    for (size_t i = 3; i < pnrs.size(); ++i) {
        CHECK(after.find(pnrs[i]) && after.find(pnrs[i])->name == "P" + std::to_string(i + 1));
    }
    CHECK(consistent(after));
    std::remove(DATA_FILE);
}

static void random_operations_stay_consistent() {
    BookingEngine engine;
    std::mt19937 rng(12951);
    std::vector<std::string> live;
    bool ok = true;
    for (int step = 0; step < 20000; ++step) {
        if (live.empty() || rng() % 100 < 55) {
            const char* wants[] = {"LOWER", "MIDDLE", "UPPER"};
            const Passenger* p = engine.book("R", 1 + rng() % 90, rng() % 2 ? 'M' : 'F', wants[rng() % 3]);
            if (p) live.push_back(p->pnr);
            ok = ok && (p != nullptr || live.size() == 60);
        } else {
            size_t i = rng() % live.size();
            ok = ok && engine.cancel(live[i]).found;
            live.erase(live.begin() + i);
        }
        ok = ok && consistent(engine);
    }
    CHECK(ok);
}

static void json_commands_work() {
    std::remove(DATA_FILE);
    BookingEngine engine;
    JsonServer server(engine, DATA_FILE);
    auto has = [](const std::string& text, const std::string& part) {
        return text.find(part) != std::string::npos;
    };
    std::string reply = server.handle(
        R"({"action":"BOOK","name":"Ann \"AJ\" O\\Neil","age":70,"gender":"F","preference":"UPPER"})");
    CHECK(has(reply, R"("name":"Ann \"AJ\" O\\Neil")"));
    CHECK(has(reply, R"("berthNumber":1,"berthType":"LOWER")"));
    CHECK(has(server.handle(R"({"action":"BOOK","name":"X","age":0,"gender":"M"})"), "\"success\":false"));
    CHECK(has(server.handle(R"({"action":"STATUS","pnr":"000000"})"), "PNR not found"));
    CHECK(has(server.handle("not json"), "Unknown action"));

    for (int i = 0; i < 59; ++i) server.handle(R"({"action":"BOOK","name":"P","age":30,"gender":"M","preference":"LOWER"})");
    CHECK(has(server.handle(R"({"action":"BOOK","name":"P","age":30,"gender":"M","preference":"LOWER"})"), "full"));
    CHECK(has(server.handle(R"({"action":"SUMMARY"})"), "\"availableBerths\":0,\"racOccupied\":18"));
    server.handle(R"({"action":"RESET"})");
    CHECK(has(server.handle(R"({"action":"SUMMARY"})"), "\"availableBerths\":32,\"racOccupied\":0"));
    std::remove(DATA_FILE);
}

#define RUN(test)                          \
    do {                                   \
        int before = failures;             \
        test();                            \
        std::cout << (failures == before ? "ok    " : "FAIL  ") << #test << "\n"; \
    } while (0)

int main() {
    RUN(booking_fills_berths_then_rac_then_waitlist);
    RUN(preference_is_used_and_falls_back);
    RUN(a_chosen_berth_is_given_if_free);
    RUN(women_and_seniors_get_lower_berths_first);
    RUN(cancelling_confirmed_runs_the_full_chain);
    RUN(cancelling_rac_promotes_only_from_the_waitlist);
    RUN(cancelling_waitlist_closes_the_gap);
    RUN(cancelling_with_empty_queues_frees_the_berth);
    RUN(repeated_cancellations_promote_in_booking_order);
    RUN(saving_and_loading_keeps_everyone_in_line);
    RUN(random_operations_stay_consistent);
    RUN(json_commands_work);
    std::cout << (failures == 0 ? "All tests passed\n" : "Some tests failed\n");
    return failures == 0 ? 0 : 1;
}
