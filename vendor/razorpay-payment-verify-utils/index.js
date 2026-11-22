// Converts rupees to paise for the Razorpay API.
function toPaise(amount) {
  return Math.round(Number(amount) * 100);
}

module.exports = { toPaise };
