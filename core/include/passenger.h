#ifndef PASSENGER_H
#define PASSENGER_H

#include <string>
#include <iostream>

enum class BerthType {
    LOWER,
    MIDDLE,
    UPPER,
    SIDE_LOWER
};

enum class PassengerStatus {
    CONFIRMED,
    RAC,
    WAITLIST,
    CANCELLED
};

struct Passenger {
    std::string name;
    int age;
    char gender;
    std::string preference;
    std::string pnr;
    PassengerStatus status;
    int berthNumber;
    int racSlot;
    int wlPosition;

    Passenger()
        : name(""), age(0), gender('M'), preference(""),
          pnr(""), status(PassengerStatus::WAITLIST),
          berthNumber(0), racSlot(-1), wlPosition(-1) {}

    Passenger(std::string n, int a, char g, std::string pref)
        : name(n), age(a), gender(g), preference(pref),
          pnr(""), status(PassengerStatus::WAITLIST),
          berthNumber(0), racSlot(-1), wlPosition(-1) {}

    void display() const {
        std::cout << "PNR: " << pnr << " | Name: " << name
                  << " | Age: " << age << " | Gender: " << gender
                  << " | Preference: " << preference << std::endl;
    }
};

#endif
