# RailReserve

A small train reservation system built around the data structures behind it. The booking engine is written in C++, a Node.js API sits in front of it, and a React site lets you pick a berth on the coach, look up a ticket and cancel it.

![The full coach, with RAC and waiting list passengers on the platform](docs/coach.png)

It started as a data structures lab project. The interesting part is what happens when somebody cancels: the first passenger in the RAC queue takes the freed berth, and the first passenger on the waiting list takes the RAC place.

## How a booking moves

One sleeper coach, one journey. New passengers fill the first row that has space.

| Status | Places | Kept in | Why this structure |
|---|---|---|---|
| Confirmed | 32 berths | Doubly linked list, one node per berth | The coach is walked in berth order to find a free berth of the right type |
| RAC (Reservation Against Cancellation) | 18 | Circular queue on a fixed array | First come, first served, and nothing has to be shifted when the front leaves |
| Waiting list | 10 | Linear queue on a fixed array | The index is the passenger's waiting list number |

Passengers are found by PNR through `std::unordered_map`.

Women and passengers aged 60 or over are offered a lower berth first. If none is left, their own preference is used. The coach has 40 berths in total, but the 8 side lower ones are not sold as confirmed berths.

### What each operation costs

| Operation | Time | Reason |
|---|---|---|
| Find a ticket by PNR | O(1) on average | Hash map lookup |
| Book or free a berth | O(n) in berths | The list is searched from the front |
| Join RAC, or leave from its front | O(1) | `(front + count) % 18` |
| Cancel in the middle of RAC | O(n) | Everyone behind moves up |
| Join the waiting list | O(1) | Added at the end |
| Leave the waiting list | O(n) | Everyone behind moves up, at most 9 people |

An array indexed by berth number would make berth access O(1). The linked list is here because the lab was about linked structures, and with 40 berths the difference cannot be noticed.

## The site

**[Try it online](https://rail-reserve-fawn.vercel.app)**. The online version has no server: the same C++ engine, compiled to WebAssembly, runs in your browser. You get a train of your own, and your bookings stay in your browser. Its answers come from [desk.js](frontend/src/browser/desk.js), which shares its code with the API.

"Watch a live demo" plays one evening at the station in about a minute: the train pulls in, people book, the queues form, three passengers cancel and the train leaves. The steps come from a second copy of the C++ engine ([evening.js](api/src/evening.js)), so real bookings are not touched.

| Find a ticket | My bookings |
|---|---|
| ![Station board showing a ticket's status](docs/find.png) | ![Tickets, one of them cancelled and torn](docs/bookings.png) |

The animations are plain CSS and the browser's own animation API, with no UI or animation library. When a cancellation moves people up, [useMoves.js](frontend/src/lib/useMoves.js) compares where each passenger was drawn before and after, and slides them from one place to the other. Animations are off for people who ask their system for reduced motion.

A PNR is enough to cancel a ticket, so the public chart never contains one. Passengers there have an id made with an HMAC of their PNR, which is how the site recognises your own tickets.

## How the parts talk

```
React site  --HTTP-->  Express API  --JSON lines over stdin/stdout-->  C++ engine  -->  bookings.dat
```

That is how it runs on your own computer. The API keeps one engine process running and sends it one command at a time, so replies cannot be mixed up. If the engine crashes or stops answering, the API starts it again and it reloads its bookings from the file. The file is replaced in one step after each change, so a crash cannot leave it half written.

## Run it

You need g++ (C++17), make and Node.js 22 or newer, on Linux or macOS.

```bash
git clone https://github.com/SinghCodes-404/rail-reserve.git
cd rail-reserve
make install
make dev
```

Open http://localhost:5173. To fill the train with made-up passengers, use "Fill the train" at the bottom of the page, or run `make seed` in a second terminal. Both clear existing bookings first.

The engine also works without the site: `make -C core run` opens a menu in the terminal.

With Docker:

```bash
docker build -t rail-reserve .
docker run -p 3001:3001 -v rail-data:/data rail-reserve
```

Then open http://localhost:3001.

## Tests

```bash
make test
```

- [core/tests/engine_test.cpp](core/tests/engine_test.cpp) covers booking order, berth preferences, cancelling from each status, the full promotion chain, saving and loading, and 20,000 random operations with a consistency check after each one.
- [api/test/api.test.js](api/test/api.test.js) runs the API against the real engine, including many requests at once and an engine crash.
- [frontend/test/tickets.test.js](frontend/test/tickets.test.js) covers how a saved ticket follows its passenger from the waiting list to a berth.

## API

| Method | Path | Does |
|---|---|---|
| POST | `/api/booking/book` | Books a ticket from `name`, `age`, `gender` (`M` or `F`) and `preference` (`LOWER`, `MIDDLE` or `UPPER`). An optional `berthNumber` asks for one berth |
| DELETE | `/api/booking/cancel/:pnr` | Cancels a ticket and lists who was promoted |
| GET | `/api/status/status/:pnr` | One ticket |
| GET | `/api/status/chart` | Every berth, and both queues in order, without PNRs |
| GET | `/api/demo` | The steps of the live demo |
| GET | `/api/status/summary` | Free places |
| POST | `/api/admin/reset` | Clears all bookings |
| POST | `/api/admin/demo` | Clears all bookings, then fills the train with made-up passengers and returns three of the tickets |

Cancelling a confirmed ticket on a full train returns the chain:

```json
{
  "success": true,
  "message": "Ticket cancelled",
  "promotions": [
    { "fromStatus": "RAC", "toStatus": "CONFIRMED", "id": "5f0c1e9ab374", "name": "Priya Nair", "gender": "F", "status": "CONFIRMED", "berthNumber": 1, "berthType": "LOWER" },
    { "fromStatus": "WAITLIST", "toStatus": "RAC", "id": "c82d40b7716e", "name": "Rahul Rao", "gender": "M", "status": "RAC", "racSlot": 0, "racPosition": 18 }
  ],
  "pnr": "604127"
}
```

## Where to look

```
core/    C++ engine
  src/booking_engine.cpp     booking, cancelling and the promotion chain
  src/confirmed_list.cpp     doubly linked list of berths
  src/rac_manager.cpp        circular queue
  src/waitlist_manager.cpp   linear queue
  src/json_server.cpp        commands from the API
  wasm.cpp                   the same commands for the online demo (`make wasm`)
api/     Express API
  src/engine.js              runs the engine process
  src/app.js                 routes
frontend/  React site
  src/store.jsx              chart, own tickets and the actions on them
  src/components/Coach.jsx   the train
  src/browser/               the online demo without a server
```

## Limits

- One coach on one date. There are no routes, fares, payments or user accounts.
- When you run it with the API, there is no login, so anyone who can reach the API can cancel tickets or clear all bookings.
- Simplified from the real rules: Indian Railways has separate quotas and a different RAC seat count.

## Licence

[MIT](LICENSE)
