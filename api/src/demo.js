// Made-up passengers that fill the train: 32 confirmed, 18 RAC and 6 waiting,
// so cancelling a confirmed ticket shows the full promotion chain.
const TOTAL = 56;

const FIRST = {
  F: ['Lakshmi', 'Kavita', 'Priya', 'Neha', 'Sneha', 'Meera', 'Pooja', 'Ritika', 'Nisha', 'Anjali'],
  M: ['Ramesh', 'Mohan', 'Rohit', 'Vikram', 'Arjun', 'Rahul', 'Aditya', 'Sanjay', 'Karan', 'Nikhil'],
};
const LAST = ['Iyer', 'Verma', 'Sharma', 'Nair', 'Malhotra', 'Rao', 'Gupta'];
const PREFERENCES = ['LOWER', 'MIDDLE', 'UPPER', 'UPPER', 'MIDDLE'];

function demoPassengers() {
  const count = { F: 0, M: 0 };
  return Array.from({ length: TOTAL }, (_, i) => {
    const gender = i % 3 === 0 ? 'F' : 'M';
    const k = count[gender]++;
    return {
      name: `${FIRST[gender][k % 10]} ${LAST[(k + Math.floor(k / 10)) % 7]}`, // no two alike
      age: 19 + ((i * 17) % 55),
      gender,
      preference: PREFERENCES[i % 5],
    };
  });
}

// Everything is queued in one go, so no other request can slip in between.
async function fillTrain(engine) {
  const replies = await Promise.all([
    engine.send({ action: 'RESET' }),
    ...demoPassengers().map((p) => engine.send({ action: 'BOOK', ...p })),
    engine.send({ action: 'SUMMARY' }),
  ]);
  // Three tickets for the visitor: a berth, first in RAC and first waiting.
  // Cancelling the first one moves the other two up.
  return { summary: replies.at(-1), mine: [replies[12], replies[33], replies[51]] };
}

module.exports = { demoPassengers, fillTrain };
