const currentMonth = () => new Date().toISOString().slice(0, 7);

// "2026-12" -> { start: 2026-12-01, end: 2027-01-01 }
const monthRange = (month) => {
  const start = new Date(`${month}-01T00:00:00.000Z`);
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1);
  return { start, end };
};

module.exports = { currentMonth, monthRange };
