/*
 * ============================================================================
 * FILE: passenger.h
 * DESCRIPTION: Data model for Passenger and related enums
 * 
 * This header defines the core passenger data structure used throughout the
 * railway reservation system. It includes:
 * - Passenger struct: holds all passenger metadata and booking status
 * - BerthType enum: categorizes berth types (LOWER, MIDDLE, UPPER, SIDE_LOWER)
 * - PassengerStatus enum: tracks the current booking state
 * 
 * WHY THIS DESIGN:
 * The Passenger struct is kept simple and lightweight so it can be easily
 * passed around, stored in multiple data structures (linked list, queue, hashmap),
 * and serialized for API responses. Enums provide type safety and clarity.
 * 
 * ============================================================================
 */

#ifndef PASSENGER_H
#define PASSENGER_H

#include <string>
#include <iostream>

// ============================================================================
// ENUM: BerthType
// ============================================================================
/*
 * BerthType categorizes the four types of berths in a coach:
 * - LOWER: Lower berth (most preferred, accessible)
 * - MIDDLE: Middle berth (middle-level preference)
 * - UPPER: Upper berth (least preferred by most)
 * - SIDE_LOWER: Side lower berth (RAC slots, typically 18 per coach)
 */
enum class BerthType {
    LOWER,
    MIDDLE,
    UPPER,
    SIDE_LOWER
};

// ============================================================================
// ENUM: PassengerStatus
// ============================================================================
/*
 * PassengerStatus tracks the booking state of a passenger at any point:
 * - CONFIRMED: Passenger has a confirmed berth assignment
 * - RAC: Passenger is in Reservation Against Cancellation (circular queue)
 * - WAITLIST: Passenger is in the waiting list (linear queue)
 * - CANCELLED: Booking was cancelled (history/audit trail)
 */
enum class PassengerStatus {
    CONFIRMED,
    RAC,
    WAITLIST,
    CANCELLED
};

// ============================================================================
// STRUCT: Passenger
// ============================================================================
/*
 * Passenger represents a single booking in the system.
 * 
 * Fields:
 * - name: Full name of the passenger
 * - age: Age (used for priority calculation if MinHeap bonus is added)
 * - gender: 'M' for Male, 'F' for Female (used for ladies' quota & priority)
 * - preference: Requested berth type ("LOWER", "MIDDLE", "UPPER")
 * - pnr: 6-digit unique booking reference (generated at booking time)
 * - status: Current booking status (CONFIRMED, RAC, WAITLIST, CANCELLED)
 * - berthNumber: Assigned berth number (1-40 for standard coach, 0 if not assigned)
 * - racSlot: Assigned RAC slot index (0-17 for standard coach, -1 if not in RAC)
 * - wlPosition: Position in waiting list (0-based index, -1 if not in WL)
 */
struct Passenger {
    std::string name;
    int age;
    char gender;                  // 'M' or 'F'
    std::string preference;       // "LOWER", "MIDDLE", or "UPPER"
    std::string pnr;             // 6-digit unique ID
    PassengerStatus status;       // Current booking status
    int berthNumber;             // 0 if not assigned
    int racSlot;                 // -1 if not in RAC
    int wlPosition;              // -1 if not in WL

    // Default constructor
    Passenger() 
        : name(""), age(0), gender('M'), preference(""),
          pnr(""), status(PassengerStatus::WAITLIST),
          berthNumber(0), racSlot(-1), wlPosition(-1) {}

    // Parameterized constructor
    Passenger(std::string n, int a, char g, std::string pref)
        : name(n), age(a), gender(g), preference(pref),
          pnr(""), status(PassengerStatus::WAITLIST),
          berthNumber(0), racSlot(-1), wlPosition(-1) {}

    // Display passenger info (for debugging)
    void display() const {
        std::cout << "PNR: " << pnr << " | Name: " << name 
                  << " | Age: " << age << " | Gender: " << gender
                  << " | Preference: " << preference << std::endl;
    }
};

#endif // PASSENGER_H
