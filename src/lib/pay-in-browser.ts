// Opens the payment step in the browser. In "mock" mode the fake Razorpay in mocks/ pays instantly;
// in "razorpay-test" mode the real Razorpay test checkout pops up.
type PaymentResult = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };

const MODE = process.env.NEXT_PUBLIC_PAYMENTS_MODE || "mock";
const MOCKS_URL = process.env.NEXT_PUBLIC_MOCKS_URL || "http://localhost:4000";

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load Razorpay"));
    document.body.appendChild(s);
  });
}

export async function payInBrowser(razorpayOrderId: string, amountRupees: number): Promise<PaymentResult> {
  if (MODE === "mock") {
    const res = await fetch(`${MOCKS_URL}/razorpay/checkout/pay`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ order_id: razorpayOrderId }),
    });
    return res.json();
  }

  await loadScript("https://checkout.razorpay.com/v1/checkout.js");
  return new Promise((resolve) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const Razorpay = (window as any).Razorpay;
    new Razorpay({
      key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      order_id: razorpayOrderId,
      amount: Math.round(amountRupees * 100),
      currency: "INR",
      name: "VibeKart",
      handler: resolve,
    }).open();
  });
}
