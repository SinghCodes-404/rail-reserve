// What the site gets to see. `idOf` turns a PNR into an id that is safe to show.
function views(idOf) {
  const withId = (ticket) => ({ ...ticket, id: idOf(ticket.pnr) });
  const publicView = ({ pnr, age, gender, ...rest }) => (pnr ? { ...rest, gender, id: idOf(pnr) } : rest);
  const chartView = (chart) => ({
    ...chart,
    confirmed: chart.confirmed.map(publicView),
    rac: chart.rac.map(publicView),
    waitlist: chart.waitlist.map(publicView),
  });
  return { withId, publicView, chartView };
}

module.exports = { views };
