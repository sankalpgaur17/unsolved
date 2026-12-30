// SolvedBox prices in US dollars a year, renewed until cancelled. `later` is the full price after the early bird period.
// Each `now` must match the price of its product in Dodo Payments, which is what the buyer really pays.
module.exports = {
  listing: { now: 20, later: 30 },
  // SolvedBox and the home page together. This is the whole price, not an extra.
  home: { now: 40, later: 50 },
};
