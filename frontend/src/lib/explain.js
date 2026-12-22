// Turns a cancellation into plain sentences for "Why did this happen?".
// `ticket` is the cancelled passenger as last seen in the chart, `promotions`
// is the list the API returned, in the order the moves happened.
export function explainCancellation(ticket, promotions) {
  return [explainFreedPlace(ticket, promotions), ...promotions.map(explainMove)]
}

function explainFreedPlace(ticket, promotions) {
  if (ticket.status === 'CONFIRMED') {
    return {
      title: `${ticket.name} left berth ${ticket.berthNumber}`,
      why: promotions.length > 0
        ? 'A free berth goes to the first person in the RAC queue.'
        : 'Nobody was in the RAC queue, so the berth is free to book.',
    }
  }
  if (ticket.status === 'RAC') {
    return {
      title: `${ticket.name} left the RAC queue`,
      why: promotions.length > 0
        ? 'Everyone behind moved up by one. That left a place at the end for the waiting list.'
        : 'Everyone behind moved up by one. Nobody was waiting to join.',
    }
  }
  return {
    title: `${ticket.name} left the waiting list`,
    why: 'Everyone behind moved up by one. No berth or RAC place was freed.',
  }
}

function explainMove(move) {
  if (move.toStatus === 'CONFIRMED') {
    return {
      title: `${move.name} got berth ${move.berthNumber}`,
      why: `${move.name} was first in the RAC queue, so the freed berth was theirs, whatever berth type they had asked for.`,
    }
  }
  return {
    title: `${move.name} moved up to RAC ${move.racPosition}`,
    why: `${move.name} was first on the waiting list and joined the end of the RAC queue. Everyone else waiting moved up by one.`,
  }
}
