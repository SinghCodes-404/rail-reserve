/*
 * ============================================================================
 * FILE: main.cpp
 * DESCRIPTION: Interactive CLI menu + JSON Server for Railway Reservation System
 * 
 * Features:
 * 1. Interactive CLI mode (default):
 *    - ASCII art header with ANSI colors
 *    - Menu-driven interface (Book/Cancel/Status/Chart/Summary/Demo/Exit)
 *    - User input validation and error handling
 *    - Automatic demo with 45 passengers and promotion chain
 *    - Color-coded output (Green=CONFIRMED, Yellow=RAC, Red=WAITLIST)
 * 
 * 2. JSON Server mode (--server flag):
 *    - Machine-readable JSON commands via stdin
 *    - JSON responses via stdout (one per line)
 *    - No ANSI colors in server mode
 *    - Suitable for API bridge communication
 * 
 * Usage:
 *   ./bin/railway           (interactive CLI mode)
 *   ./bin/railway --server  (JSON server mode)
 * 
 * ============================================================================
 */

#include "include/booking_engine.h"
#include <iostream>
#include <iomanip>
#include <string>
#include <cctype>
#include <sstream>

using namespace std;

// ============================================================================
// ANSI COLOR CODES
// ============================================================================
#define COLOR_GREEN     "\033[32m"
#define COLOR_YELLOW    "\033[33m"
#define COLOR_RED       "\033[31m"
#define COLOR_CYAN      "\033[36m"
#define COLOR_RESET     "\033[0m"
#define COLOR_BOLD      "\033[1m"

// ============================================================================
// JSON SERVER MODE HELPER FUNCTIONS
// ============================================================================

/*
 * Helper: Escape quotes in JSON string values
 */
string escapeJSON(const string& input) {
    string result;
    for (char c : input) {
        if (c == '"') result += "\\\"";
        else if (c == '\\') result += "\\\\";
        else if (c == '\n') result += "\\n";
        else if (c == '\r') result += "\\r";
        else result += c;
    }
    return result;
}

/*
 * Convert Passenger object to JSON string (compact, no colors)
 */
string passengerToJSON(Passenger& p) {
    stringstream ss;
    ss << "{\"name\":\"" << escapeJSON(p.name) << "\",";
    ss << "\"age\":" << p.age << ",";
    ss << "\"gender\":\"" << p.gender << "\",";
    ss << "\"pnr\":\"" << p.pnr << "\",";
    ss << "\"status\":\"" << (p.status == PassengerStatus::CONFIRMED ? "CONFIRMED" : 
                               p.status == PassengerStatus::RAC ? "RAC" : "WAITLIST") << "\"";
    
    if (p.status == PassengerStatus::CONFIRMED) {
        ss << ",\"berthNumber\":" << p.berthNumber;
    } else if (p.status == PassengerStatus::RAC) {
        ss << ",\"racSlot\":" << p.racSlot;
    } else {
        ss << ",\"wlPosition\":" << p.wlPosition;
    }
    ss << "}";
    return ss.str();
}

/*
 * Parse incoming JSON command from stdin
 * Supports: BOOK, CANCEL, STATUS, CHART, SUMMARY, EXIT
 */
struct JSONCommand {
    string action;
    string name;
    int age;
    char gender;
    string preference;
    string pnr;
};

JSONCommand parseCommand(const string& line) {
    JSONCommand cmd;
    cmd.action = "";
    cmd.name = "";
    cmd.age = 0;
    cmd.gender = 'M';
    cmd.preference = "LOWER";
    cmd.pnr = "";
    
    // Parse action (required)
    size_t action_pos = line.find("\"action\"");
    if (action_pos != string::npos) {
        size_t start = line.find("\"", action_pos + 8) + 1;
        size_t end = line.find("\"", start);
        if (start > 0 && end != string::npos) {
            cmd.action = line.substr(start, end - start);
        }
    }
    
    // Parse name (for BOOK)
    size_t name_pos = line.find("\"name\"");
    if (name_pos != string::npos) {
        size_t start = line.find("\"", name_pos + 6) + 1;
        size_t end = line.find("\"", start);
        if (start > 0 && end != string::npos) {
            cmd.name = line.substr(start, end - start);
        }
    }
    
    // Parse age (for BOOK)
    size_t age_pos = line.find("\"age\"");
    if (age_pos != string::npos) {
        size_t start = line.find(":", age_pos) + 1;
        size_t end = line.find(",", start);
        if (end == string::npos) end = line.find("}", start);
        if (start > 0 && end != string::npos) {
            try {
                cmd.age = stoi(line.substr(start, end - start));
            } catch (...) { }
        }
    }
    
    // Parse gender (for BOOK)
    size_t gender_pos = line.find("\"gender\"");
    if (gender_pos != string::npos) {
        size_t start = line.find("\"", gender_pos + 8) + 1;
        if (start > 0 && start < line.length()) {
            cmd.gender = toupper(line[start]);
        }
    }
    
    // Parse preference (for BOOK)
    size_t pref_pos = line.find("\"preference\"");
    if (pref_pos != string::npos) {
        size_t start = line.find("\"", pref_pos + 12) + 1;
        size_t end = line.find("\"", start);
        if (start > 0 && end != string::npos) {
            cmd.preference = line.substr(start, end - start);
        }
    }
    
    // Parse PNR (for CANCEL, STATUS)
    size_t pnr_pos = line.find("\"pnr\"");
    if (pnr_pos != string::npos) {
        size_t start = line.find("\"", pnr_pos + 5) + 1;
        size_t end = line.find("\"", start);
        if (start > 0 && end != string::npos) {
            cmd.pnr = line.substr(start, end - start);
        }
    }
    
    return cmd;
}

/*
 * SERVER MODE: Main JSON command loop
 * Reads JSON commands from stdin, processes them, outputs JSON responses
 */
void runServerMode(BookingEngine*& engine) {
    string line;
    
    // Get the bookings.dat file path (same directory as binary)
    // For simplicity, use relative path from current directory
    string bookingFile = "bookings.dat";
    
    // Load previous bookings
    engine->loadFromFile(bookingFile);
    
    while (getline(cin, line)) {
        if (line.empty()) continue;
        
        JSONCommand cmd = parseCommand(line);
        
        // Action: BOOK
        if (cmd.action == "BOOK") {
            if (cmd.name.empty() || cmd.age <= 0 || cmd.age > 100) {
                cout << "{\"success\":false,\"error\":\"Invalid input: name/age required\"}" << endl;
                cout.flush();
                continue;
            }
            
            string pnr = engine->bookTicket(cmd.name, cmd.age, cmd.gender, cmd.preference);
            
            if (pnr == "FAILED") {
                cout << "{\"success\":false,\"error\":\"All berths, RAC and Waiting List are full\"}" << endl;
            } else {
                // Save bookings to file after successful booking
                engine->saveToFile(bookingFile);
                
                // Get the passenger object to get all details
                Passenger* passenger = engine->getPassenger(pnr);
                if (passenger == nullptr) {
                    cout << "{\"success\":false,\"error\":\"Failed to retrieve booking details\"}" << endl;
                } else {
                    stringstream ss;
                    ss << "{\"success\":true,"
                       << "\"pnr\":\"" << passenger->pnr << "\","
                       << "\"name\":\"" << escapeJSON(passenger->name) << "\","
                       << "\"age\":" << passenger->age << ","
                       << "\"gender\":\"" << passenger->gender << "\","
                       << "\"status\":\"";
                    
                    // Add status-specific fields
                    if (passenger->status == PassengerStatus::CONFIRMED) {
                        ss << "CONFIRMED\","
                           << "\"berthNumber\":" << passenger->berthNumber << ","
                           << "\"berthType\":\"" << passenger->preference << "\"";
                    } else if (passenger->status == PassengerStatus::RAC) {
                        ss << "RAC\","
                           << "\"racSlot\":" << passenger->racSlot;
                    } else if (passenger->status == PassengerStatus::WAITLIST) {
                        ss << "WAITLIST\","
                           << "\"wlPosition\":" << (passenger->wlPosition + 1);
                    }
                    
                    ss << "}";
                    cout << ss.str() << endl;
                }
            }
            cout.flush();
        }
        
        // Action: CANCEL
        else if (cmd.action == "CANCEL") {
            if (cmd.pnr.empty()) {
                cout << "{\"success\":false,\"error\":\"PNR required\"}" << endl;
            } else {
                bool cancelled = engine->cancelTicket(cmd.pnr);
                if (cancelled) {
                    engine->saveToFile(bookingFile);

                    // Build promotions array from cancellation result
                    stringstream ss;
                    ss << "{\"success\":true,\"message\":\"Ticket cancelled\",\"promotions\":[";
                    const auto& promos = engine->getLastPromotions();
                    for (size_t i = 0; i < promos.size(); ++i) {
                        if (i > 0) ss << ",";
                        ss << "{\"pnr\":\"" << promos[i].pnr << "\""
                           << ",\"fromStatus\":\"" << promos[i].fromStatus << "\""
                           << ",\"toStatus\":\"" << promos[i].toStatus << "\"";
                        if (promos[i].toStatus == "CONFIRMED")
                            ss << ",\"berthNumber\":" << promos[i].berthNumber;
                        if (promos[i].toStatus == "RAC")
                            ss << ",\"racSlot\":" << promos[i].racSlot;
                        ss << "}";
                    }
                    ss << "]}";
                    cout << ss.str() << endl;
                } else {
                    cout << "{\"success\":false,\"error\":\"PNR not found\"}" << endl;
                }
            }
            cout.flush();
        }
        
        // Action: STATUS
        else if (cmd.action == "STATUS") {
            if (cmd.pnr.empty()) {
                cout << "{\"success\":false,\"error\":\"PNR required\"}" << endl;
            } else {
                Passenger* passenger = engine->getPassenger(cmd.pnr);
                if (passenger == nullptr) {
                    cout << "{\"success\":false,\"error\":\"PNR not found\"}" << endl;
                } else {
                    stringstream ss;
                    ss << "{\"success\":true,\"passenger\":{"
                       << "\"pnr\":\"" << passenger->pnr << "\","
                       << "\"name\":\"" << escapeJSON(passenger->name) << "\","
                       << "\"age\":" << passenger->age << ","
                       << "\"gender\":\"" << passenger->gender << "\","
                       << "\"status\":\"";
                    
                    if (passenger->status == PassengerStatus::CONFIRMED) {
                        ss << "CONFIRMED"
                           << "\",\"berthNumber\":" << passenger->berthNumber
                           << ",\"berthType\":\"" << passenger->preference << "\"";
                    } else if (passenger->status == PassengerStatus::RAC) {
                        ss << "RAC\",\"racSlot\":" << passenger->racSlot;
                    } else if (passenger->status == PassengerStatus::WAITLIST) {
                        ss << "WAITLIST\",\"wlPosition\":" << (passenger->wlPosition + 1);
                    } else {
                        ss << "CANCELLED";
                    }
                    
                    ss << "}}";
                    cout << ss.str() << endl;
                }
            }
            cout.flush();
        }
        
        // Action: CHART
        else if (cmd.action == "CHART") {
            ConfirmedList* cl = engine->getConfirmedList();
            RACManager* rm = engine->getRACManager();
            WaitlistManager* wm = engine->getWaitlistManager();

            stringstream ss;
            ss << "{\"success\":true,\"confirmed\":[";

            // Iterate confirmed berths (skip SIDE_LOWER — those are RAC slots)
            int rawTotal = engine->getRawTotalBerths();
            bool first = true;
            for (int b = 1; b <= rawTotal; ++b) {
                // Derive berth type from number (same layout as ConfirmedList::getBerthType)
                string bType;
                if ((b >= 1 && b <= 8) || (b >= 25 && b <= 32)) bType = "LOWER";
                else if (b >= 9 && b <= 16) bType = "MIDDLE";
                else if (b >= 17 && b <= 24) bType = "UPPER";
                else bType = "SIDE_LOWER";

                // SIDE_LOWER berths are RAC slots — exclude from confirmed section
                if (bType == "SIDE_LOWER") continue;

                if (!first) ss << ",";
                first = false;
                ss << "{\"berthNumber\":" << b
                   << ",\"berthType\":\"" << bType << "\"";

                Passenger* p = cl->getPassenger(b);
                if (p != nullptr) {
                    ss << ",\"occupied\":true"
                       << ",\"pnr\":\"" << p->pnr << "\""
                       << ",\"name\":\"" << escapeJSON(p->name) << "\""
                       << ",\"age\":" << p->age
                       << ",\"gender\":\"" << p->gender << "\"";
                } else {
                    ss << ",\"occupied\":false";
                }
                ss << "}";
            }

            ss << "],\"rac\":[";

            // Iterate RAC passengers (scan all slots, output non-null)
            first = true;
            {
                Passenger** racQueue = rm->getPassengers();
                int racCap = rm->getCapacity();
                // We don't have access to 'front' directly, but we can scan all slots
                // and output non-null ones. Order doesn't strictly matter for chart display.
                for (int i = 0; i < racCap; ++i) {
                    if (racQueue[i] != nullptr) {
                        if (!first) ss << ",";
                        first = false;
                        Passenger* p = racQueue[i];
                        ss << "{\"racSlot\":" << p->racSlot
                           << ",\"pnr\":\"" << p->pnr << "\""
                           << ",\"name\":\"" << escapeJSON(p->name) << "\""
                           << ",\"age\":" << p->age
                           << ",\"gender\":\"" << p->gender << "\"}";
                    }
                }
            }

            ss << "],\"waitlist\":[";

            // Iterate WL passengers
            first = true;
            for (int i = 0; i < wm->getCount(); ++i) {
                Passenger* p = wm->getPassengerByIndex(i);
                if (p != nullptr) {
                    if (!first) ss << ",";
                    first = false;
                    ss << "{\"wlPosition\":" << (p->wlPosition + 1)
                       << ",\"pnr\":\"" << p->pnr << "\""
                       << ",\"name\":\"" << escapeJSON(p->name) << "\""
                       << ",\"age\":" << p->age
                       << ",\"gender\":\"" << p->gender << "\"}";
                }
            }

            ss << "],\"stats\":{"
               << "\"confirmedOccupied\":" << cl->getOccupiedCount()
               << ",\"confirmedTotal\":" << cl->getTotalBerths()  // 32 (non-SIDE_LOWER)
               << ",\"racOccupied\":" << rm->getCount()
               << ",\"racTotal\":" << rm->getCapacity()
               << ",\"wlOccupied\":" << wm->getCount()
               << ",\"wlTotal\":" << wm->getCapacity()
               << "}}";

            cout << ss.str() << endl;
            cout.flush();
        }

        // Action: SUMMARY
        else if (cmd.action == "SUMMARY") {
            int availableBerths = engine->getAvailableBerths();
            int racOccupied = engine->getRACCount();
            int racTotal = engine->getRACCapacity();
            int wlOccupied = engine->getWLCount();
            int wlTotal = engine->getWLCapacity();
            int totalCapacity = engine->getTotalBerths();

            stringstream ss;
            ss << "{\"success\":true,"
               << "\"availableBerths\":" << availableBerths << ","
               << "\"racOccupied\":" << racOccupied << ","
               << "\"racTotal\":" << racTotal << ","
               << "\"wlOccupied\":" << wlOccupied << ","
               << "\"wlTotal\":" << wlTotal << ","
               << "\"totalCapacity\":" << totalCapacity << "}";
            cout << ss.str() << endl;
            cout.flush();
        }
        
        // Action: RESET — reinitialize entire engine state (for demo/testing)
        else if (cmd.action == "RESET") {
            // Delete existing bookings file so the new engine starts fresh
            std::remove(bookingFile.c_str());

            // Destroy the old engine and create a fresh one
            delete engine;
            engine = new BookingEngine(40);

            cout << "{\"success\":true,\"message\":\"System reset. All bookings cleared.\"}" << endl;
            cout.flush();
        }

        // Action: EXIT
        else if (cmd.action == "EXIT") {
            cout << "{\"success\":true,\"message\":\"Server shutting down\"}" << endl;
            cout.flush();
            break;
        }

        // Unknown action
        else {
            cout << "{\"success\":false,\"error\":\"Unknown action: " << escapeJSON(cmd.action) << "\"}" << endl;
            cout.flush();
        }
    }
}

// ============================================================================
// ANSI COLOR CODES
// ============================================================================
#define COLOR_GREEN     "\033[32m"
#define COLOR_YELLOW    "\033[33m"
#define COLOR_RED       "\033[31m"
#define COLOR_CYAN      "\033[36m"
#define COLOR_RESET     "\033[0m"
#define COLOR_BOLD      "\033[1m"

// ============================================================================
// HELPER FUNCTIONS FOR UI
// ============================================================================

void printHeader() {
    cout << "\n";
    cout << COLOR_BOLD << COLOR_CYAN;
    cout << "╔════════════════════════════════════════════════════════════════════════════════╗\n";
    cout << "║                                                                                ║\n";
    cout << "║                  INDIAN RAILWAY RESERVATION SYSTEM                            ║\n";
    cout << "║                                                                                ║\n";
    cout << "║                    Powered by C++ DSA Engine                                  ║\n";
    cout << "║             DoublyLinkedList | CircularQueue | LinearQueue | HashMap          ║\n";
    cout << "║                                                                                ║\n";
    cout << "╚════════════════════════════════════════════════════════════════════════════════╝\n";
    cout << COLOR_RESET << "\n";
}

void printMenu() {
    cout << "\n" << COLOR_BOLD << "═══════════════════════════════════════════════════════════════" << COLOR_RESET << "\n";
    cout << COLOR_BOLD << "                         MAIN MENU" << COLOR_RESET << "\n";
    cout << COLOR_BOLD << "═══════════════════════════════════════════════════════════════" << COLOR_RESET << "\n\n";
    
    cout << "  " << COLOR_CYAN << "1" << COLOR_RESET << " - Book Ticket\n";
    cout << "  " << COLOR_CYAN << "2" << COLOR_RESET << " - Cancel Ticket (by PNR)\n";
    cout << "  " << COLOR_CYAN << "3" << COLOR_RESET << " - Check PNR Status\n";
    cout << "  " << COLOR_CYAN << "4" << COLOR_RESET << " - View Full Train Chart\n";
    cout << "  " << COLOR_CYAN << "5" << COLOR_RESET << " - View Availability Summary\n";
    cout << "  " << COLOR_CYAN << "6" << COLOR_RESET << " - Run Auto Demo (45 passengers + cancellations)\n";
    cout << "  " << COLOR_CYAN << "0" << COLOR_RESET << " - Exit\n\n";
    
    cout << COLOR_BOLD << "═══════════════════════════════════════════════════════════════" << COLOR_RESET << "\n";
    cout << "Enter your choice: ";
}

void printSectionHeader(const string& title) {
    cout << "\n" << COLOR_BOLD << COLOR_CYAN;
    cout << "╔════════════════════════════════════════════════════════════════════════════════╗\n";
    cout << "║  " << left << setw(78) << title << "║\n";
    cout << "╚════════════════════════════════════════════════════════════════════════════════╝\n";
    cout << COLOR_RESET;
}

void printSeparator() {
    cout << "───────────────────────────────────────────────────────────────────────────────────\n";
}

char getGenderInput() {
    string input;
    while (true) {
        cout << "Enter gender (M/F): ";
        cin >> input;
        if (input.length() == 1 && (toupper(input[0]) == 'M' || toupper(input[0]) == 'F')) {
            return toupper(input[0]);
        }
        cout << COLOR_RED << "Invalid input! Please enter M or F." << COLOR_RESET << "\n";
    }
}

int getAgeInput() {
    int age;
    while (true) {
        cout << "Enter age (1-100): ";
        if (cin >> age && age > 0 && age <= 100) {
            return age;
        }
        cin.clear();
        cin.ignore(10000, '\n');
        cout << COLOR_RED << "Invalid input! Please enter a valid age." << COLOR_RESET << "\n";
    }
}

string getPreferenceInput() {
    string pref;
    while (true) {
        cout << "Enter seat preference (LOWER/MIDDLE/UPPER/SIDE_LOWER): ";
        cin >> pref;
        
        for (auto& c : pref) c = toupper(c);
        
        if (pref == "LOWER" || pref == "MIDDLE" || pref == "UPPER" || pref == "SIDE_LOWER") {
            return pref;
        }
        cout << COLOR_RED << "Invalid preference! Choose: LOWER, MIDDLE, UPPER, or SIDE_LOWER" << COLOR_RESET << "\n";
    }
}

string getPNRInput() {
    string pnr;
    while (true) {
        cout << "Enter PNR (6 digits): ";
        cin >> pnr;
        if (pnr.length() == 6 && pnr.find_first_not_of("0123456789") == string::npos) {
            return pnr;
        }
        cout << COLOR_RED << "Invalid PNR! Please enter 6 digits." << COLOR_RESET << "\n";
    }
}

// ============================================================================
// MAIN INTERACTIVE FUNCTIONS
// ============================================================================

void bookTicketMenu(BookingEngine* engine) {
    printSectionHeader("BOOK TICKET");
    printSeparator();
    
    string name;
    cout << "Enter passenger name: ";
    cin.ignore();
    getline(cin, name);
    
    int age = getAgeInput();
    char gender = getGenderInput();
    string preference = getPreferenceInput();
    
    cout << "\n" << COLOR_BOLD << "Processing booking..." << COLOR_RESET << "\n";
    printSeparator();
    
    string pnr = engine->bookTicket(name, age, gender, preference);
    
    cout << "\n";
    if (pnr != "BOOKING_FAILED") {
        cout << COLOR_GREEN << COLOR_BOLD << "✓ BOOKING SUCCESSFUL" << COLOR_RESET << "\n";
        cout << "PNR: " << COLOR_BOLD << pnr << COLOR_RESET << "\n";
        cout << "Status: " << engine->getPNRStatus(pnr) << "\n";
    } else {
        cout << COLOR_RED << COLOR_BOLD << "✗ BOOKING FAILED" << COLOR_RESET << "\n";
        cout << "All available slots (confirmed, RAC, waitlist) are full.\n";
    }
    printSeparator();
}

void cancelTicketMenu(BookingEngine* engine) {
    printSectionHeader("CANCEL TICKET");
    printSeparator();
    
    string pnr = getPNRInput();
    
    cout << "\n" << COLOR_BOLD << "Processing cancellation..." << COLOR_RESET << "\n";
    cout << COLOR_BOLD << "Please note: Promotion chain will be executed automatically" << COLOR_RESET << "\n";
    printSeparator();
    
    bool success = engine->cancelTicket(pnr);
    
    cout << "\n";
    if (success) {
        cout << COLOR_GREEN << COLOR_BOLD << "✓ CANCELLATION SUCCESSFUL" << COLOR_RESET << "\n";
    } else {
        cout << COLOR_RED << COLOR_BOLD << "✗ CANCELLATION FAILED" << COLOR_RESET << "\n";
        cout << "PNR not found in the system.\n";
    }
    printSeparator();
}

void checkPNRStatusMenu(BookingEngine* engine) {
    printSectionHeader("CHECK PNR STATUS");
    printSeparator();
    
    string pnr = getPNRInput();
    
    cout << "\n" << COLOR_BOLD << "Retrieving status (O(1) lookup)..." << COLOR_RESET << "\n";
    printSeparator();
    
    string status = engine->getPNRStatus(pnr);
    
    cout << "\nPNR: " << COLOR_BOLD << pnr << COLOR_RESET << "\n";
    
    if (status == "NOT_FOUND") {
        cout << COLOR_RED << "Status: NOT FOUND" << COLOR_RESET << "\n";
    } else {
        cout << "Status: " << status << "\n";
    }
    printSeparator();
}

void viewTrainChartMenu(BookingEngine* engine) {
    printSectionHeader("VIEW FULL TRAIN CHART");
    cout << "\n";
    engine->printFullChart();
}

void viewAvailabilitySummaryMenu(BookingEngine* engine) {
    printSectionHeader("AVAILABILITY SUMMARY");
    cout << "\n";
    engine->printAvailabilitySummary();
}

void runDemoMenu(BookingEngine* engine) {
    printSectionHeader("AUTOMATED DEMO: 45 PASSENGERS + PROMOTION CHAIN");
    printSeparator();
    
    cout << "\n" << COLOR_BOLD << "Phase 1: Booking 45 passengers with varied preferences" << COLOR_RESET << "\n";
    printSeparator();
    
    struct TestPassenger {
        string name;
        int age;
        char gender;
        string preference;
    } passengers[] = {
        {"Rajesh Kumar", 45, 'M', "LOWER"},
        {"Priya Singh", 28, 'F', "MIDDLE"},
        {"Amit Patel", 35, 'M', "UPPER"},
        {"Seema Desai", 68, 'F', "LOWER"},
        {"Vikas Kumar", 42, 'M', "MIDDLE"},
        {"Anjali Sharma", 31, 'F', "LOWER"},
        {"Ravi Patel", 55, 'M', "UPPER"},
        {"Neha Singh", 26, 'F', "MIDDLE"},
        {"Mohit Verma", 39, 'M', "LOWER"},
        {"Divya Nair", 33, 'F', "UPPER"},
        
        {"Suresh Kumar", 52, 'M', "MIDDLE"},
        {"Meera Gupta", 29, 'F', "LOWER"},
        {"Vikram Singh", 47, 'M', "UPPER"},
        {"Pooja Iyer", 35, 'F', "MIDDLE"},
        {"Arjun Rao", 41, 'M', "LOWER"},
        {"Kavya Sharma", 28, 'F', "MIDDLE"},
        {"Rohan Kapoor", 38, 'M', "UPPER"},
        {"Simran Patel", 30, 'F', "LOWER"},
        {"Deepak Sinha", 44, 'M', "MIDDLE"},
        {"Esha Verma", 32, 'F', "UPPER"},
        
        {"Nikhil Gupta", 36, 'M', "LOWER"},
        {"Preeti Nair", 27, 'F', "MIDDLE"},
        {"Arun Singh", 50, 'M', "UPPER"},
        {"Sneha Desai", 25, 'F', "LOWER"},
        {"Bhavesh Rao", 43, 'M', "MIDDLE"},
        {"Chitra Iyer", 34, 'F', "UPPER"},
        {"Darshan Patel", 46, 'M', "LOWER"},
        {"Eesha Sharma", 29, 'F', "MIDDLE"},
        {"Faisal Khan", 40, 'M', "UPPER"},
        {"Gita Verma", 31, 'F', "LOWER"},
        
        {"Harish Kumar", 48, 'M', "MIDDLE"},
        {"Ishita Singh", 26, 'F', "UPPER"},
        {"Javed Ahmed", 38, 'M', "LOWER"},
        {"Kaveri Nair", 33, 'F', "MIDDLE"},
        {"Lokesh Patel", 51, 'M', "UPPER"},
        {"Meghna Desai", 30, 'F', "LOWER"},
        {"Nitin Rao", 37, 'M', "MIDDLE"},
        {"Olivia Sharma", 24, 'F', "UPPER"},
        {"Prakash Iyer", 49, 'M', "LOWER"},
        {"Qasim Khan", 35, 'M', "MIDDLE"},
        
        {"Rahul Gupta", 39, 'M', "UPPER"},
        {"Sunita Verma", 28, 'F', "LOWER"},
        {"Tomar Singh", 44, 'M', "MIDDLE"},
        {"Usha Nair", 32, 'F', "UPPER"},
        {"Vikram Desai", 47, 'M', "LOWER"}
    };
    
    string bookedPNRs[45];
    int bookedCount = 0;
    
    for (int i = 0; i < 45; i++) {
        string pnr = engine->bookTicket(
            passengers[i].name,
            passengers[i].age,
            passengers[i].gender,
            passengers[i].preference
        );
        
        if (pnr != "BOOKING_FAILED") {
            bookedPNRs[i] = pnr;
            bookedCount++;
        }
    }
    
    cout << "\n" << COLOR_BOLD << "✓ Booked " << bookedCount << "/45 passengers" << COLOR_RESET << "\n";
    cout << "  - Confirmed: 40, RAC: 5, Waitlist: " << (bookedCount - 45) << "\n";
    printSeparator();
    
    cout << "\n" << COLOR_BOLD << "Current System State:" << COLOR_RESET << "\n";
    engine->printAvailabilitySummary();
    
    cout << "\n" << COLOR_BOLD << "Phase 2: Cancelling specific passengers to trigger promotions" << COLOR_RESET << "\n";
    printSeparator();
    
    cout << "\n" << COLOR_BOLD << COLOR_RED << "CANCELLATION 1: Rajesh Kumar (Berth #1)" << COLOR_RESET << "\n";
    engine->cancelTicket(bookedPNRs[0]);
    
    cout << "\n" << COLOR_BOLD << COLOR_RED << "CANCELLATION 2: Priya Singh (Berth #9)" << COLOR_RESET << "\n";
    engine->cancelTicket(bookedPNRs[1]);
    
    cout << "\n" << COLOR_BOLD << COLOR_RED << "CANCELLATION 3: Amit Patel (Berth #17)" << COLOR_RESET << "\n";
    engine->cancelTicket(bookedPNRs[2]);
    
    printSeparator();
    cout << "\n" << COLOR_BOLD << "Final System State After Promotions:" << COLOR_RESET << "\n";
    engine->printAvailabilitySummary();
    
    cout << "\n" << COLOR_BOLD << COLOR_GREEN << "✓ DEMO COMPLETED SUCCESSFULLY" << COLOR_RESET << "\n";
    printSeparator();
}

// ============================================================================
// MAIN PROGRAM
// ============================================================================

int main(int argc, char* argv[]) {
    BookingEngine* engine = new BookingEngine(40);
    
    // ========================================================================
    // CHECK FOR --SERVER FLAG (JSON mode)
    // ========================================================================
    if (argc > 1 && string(argv[1]) == "--server") {
        // JSON SERVER MODE: No interactive menu, pure stdin/stdout JSON
        runServerMode(engine);
        delete engine;
        return 0;
    }
    
    // ========================================================================
    // INTERACTIVE CLI MODE (default)
    // ========================================================================
    printHeader();
    
    cout << COLOR_CYAN << COLOR_BOLD 
         << "Welcome to the Indian Railway Reservation System!\n"
         << "This system demonstrates advanced DSA concepts:\n"
         << "  • DoublyLinkedList for confirmed berths\n"
         << "  • CircularQueue for RAC management\n"
         << "  • LinearQueue for waiting list\n"
         << "  • HashMap for O(1) PNR lookups\n"
         << COLOR_RESET << "\n";
    
    int choice;
    bool running = true;
    
    while (running) {
        printMenu();
        cin >> choice;
        
        switch (choice) {
            case 1:
                bookTicketMenu(engine);
                break;
            case 2:
                cancelTicketMenu(engine);
                break;
            case 3:
                checkPNRStatusMenu(engine);
                break;
            case 4:
                viewTrainChartMenu(engine);
                break;
            case 5:
                viewAvailabilitySummaryMenu(engine);
                break;
            case 6:
                runDemoMenu(engine);
                break;
            case 0:
                cout << "\n" << COLOR_CYAN << COLOR_BOLD 
                     << "Thank you for using Indian Railway Reservation System!\n"
                     << "Exiting...\n"
                     << COLOR_RESET << "\n";
                running = false;
                break;
            default:
                cout << COLOR_RED << "Invalid choice! Please enter 0-6." << COLOR_RESET << "\n";
        }
    }
    
    delete engine;
    
    return 0;
}
