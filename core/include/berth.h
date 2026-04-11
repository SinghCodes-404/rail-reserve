/*
 * ============================================================================
 * FILE: berth.h
 * DESCRIPTION: Data model for Berth and berth management utilities
 * 
 * This header defines the Berth struct which represents a single berth seat
 * in a railway coach. It includes:
 * - Berth struct: holds berth metadata and occupant information
 * - Helper function: berthTypeToString() for enum-to-string conversion
 * 
 * WHY THIS DESIGN:
 * A coach typically has 40 berths arranged as:
 *   - 18 LOWER berths (most sought after)
 *   - 18 MIDDLE berths
 *   - 4 UPPER berths
 *   - [SIDE_LOWER berths are handled separately as RAC slots]
 * 
 * Each berth is kept as a simple node that can be linked in a DoublyLinkedList.
 * The isOccupied flag allows fast state checking without dereferencing the pointer.
 * The occupant pointer enables O(1) access to passenger details.
 * 
 * ============================================================================
 */

#ifndef BERTH_H
#define BERTH_H

#include "passenger.h"
#include <string>

// ============================================================================
// HELPER FUNCTION: berthTypeToString (Forward Declaration)
// ============================================================================
inline std::string berthTypeToString(BerthType t);

// ============================================================================
// STRUCT: Berth
// ============================================================================
/*
 * Berth represents a single seat/berth in a railway coach.
 * 
 * Fields:
 * - berthNumber: Unique identifier (1-40 for a standard coach)
 * - type: The berth type (LOWER, MIDDLE, UPPER, SIDE_LOWER)
 * - isOccupied: Boolean flag indicating if the berth is currently booked
 * - occupant: Pointer to the Passenger occupying this berth (nullptr if empty)
 * 
 * NOTE: We use a pointer (not a copy) to avoid duplication. The Passenger
 * object is owned and managed by the DoublyLinkedList for confirmed berths.
 */
struct Berth {
    int berthNumber;
    BerthType type;
    bool isOccupied;
    Passenger* occupant;           // nullptr if berth is empty

    // Default constructor
    Berth() 
        : berthNumber(0), type(BerthType::LOWER), 
          isOccupied(false), occupant(nullptr) {}

    // Parameterized constructor
    Berth(int num, BerthType t)
        : berthNumber(num), type(t), 
          isOccupied(false), occupant(nullptr) {}

    // Constructor with all fields
    Berth(int num, BerthType t, Passenger* occ)
        : berthNumber(num), type(t), 
          isOccupied(occ != nullptr), occupant(occ) {}

    // Display berth info (for debugging/chart generation)
    void display() const {
        std::string typeStr = berthTypeToString(type);
        std::cout << "Berth #" << berthNumber << " (" << typeStr << ") - ";
        if (isOccupied && occupant) {
            std::cout << "OCCUPIED by " << occupant->name;
        } else {
            std::cout << "EMPTY";
        }
        std::cout << std::endl;
    }
};

// ============================================================================
// HELPER FUNCTION: berthTypeToString (Implementation)
// ============================================================================
/*
 * Converts a BerthType enum value to its string representation.
 * Used for display, logging, and API responses.
 * 
 * @param t: The BerthType enum value
 * @return: String representation ("LOWER", "MIDDLE", "UPPER", or "SIDE_LOWER")
 */
inline std::string berthTypeToString(BerthType t) {
    switch (t) {
        case BerthType::LOWER:
            return "LOWER";
        case BerthType::MIDDLE:
            return "MIDDLE";
        case BerthType::UPPER:
            return "UPPER";
        case BerthType::SIDE_LOWER:
            return "SIDE_LOWER";
        default:
            return "UNKNOWN";
    }
}

#endif // BERTH_H
