// Day 10 · Two people, one item (Transactions & race conditions)
// Check passes when: Stock never below zero, three identical requests with one key create one order,
// a failure mid-checkout leaves no half order.
import crypto from "crypto";
import { fail, pass, type DayCheck } from "./lib/runner";
import { loginAs, type ACCOUNTS } from "./lib/http";
import { sql } from "./lib/db";
import { mockPost } from "./lib/mocks";
import { addToCart, allAtOnce, emptyCart, placeOrder } from "./lib/shop";

const CHECKER_ID = 12; // checker@vibekart.test
const CHECKER_ADDRESS = 3;
const LAST_ITEM = 11; // "Code Like a Pro": the check sets its stock to 1
const PLENTY = 5; // the kettle: 100,000 in stock
// Six shoppers, each with their own cart and saved address (prisma/seed.ts), share the 500 taps.
const BUYERS: [keyof typeof ACCOUNTS, number][] = [["checker", 3], ["eval1", 5], ["eval2", 6], ["eval3", 7], ["eval4", 8], ["eval5", 9]];

async function lastOrderId() {
  const [row] = await sql("SELECT coalesce(max(id), 0)::int AS id FROM orders");
  return row.id as number;
}

// Orders made after afterId: the checker's, or (with a product) anyone's that contain it.
async function newOrders(afterId: number, productId?: number) {
  const rows = productId
    ? await sql("SELECT DISTINCT o.id FROM orders o JOIN order_items i ON i.order_id = o.id WHERE o.id > $1 AND i.product_id = $2", [afterId, productId])
    : await sql("SELECT id FROM orders WHERE id > $1 AND user_id = $2", [afterId, CHECKER_ID]);
  return rows.length;
}

async function stockOf(productId: number) {
  const [row] = await sql("SELECT stock FROM products WHERE id = $1", [productId]);
  return Number(row.stock);
}

const check: DayCheck = {
  day: 10,
  title: "Two people, one item",
  note: "This day fires 500 purchases at once. It takes up to a minute.",
  items: [
    {
      title: "500 taps on Buy for the last item at once: stock never goes below zero and exactly one order is made",
      hint: "Inside one transaction, decrement atomically (UPDATE ... SET stock = stock - 1 WHERE stock >= 1) and stop if no row changed.",
      async run() {
        const buyers = await Promise.all(BUYERS.map(async ([account, address]) => ({ session: await loginAs(account), address })));
        for (const b of buyers) await emptyCart(b.session);
        await sql("UPDATE products SET stock = 1 WHERE id = $1", [LAST_ITEM]);
        const before = await lastOrderId();
        try {
          for (const b of buyers) await addToCart(b.session, LAST_ITEM);
          await allAtOnce(500, (i) => {
            const b = buyers[i % buyers.length];
            return placeOrder(b.session, b.address, crypto.randomUUID(), 120000);
          });
          const stock = await stockOf(LAST_ITEM);
          const orders = await newOrders(before, LAST_ITEM);
          if (stock < 0) return fail(`Stock is now ${stock}, and ${orders} orders were made for 1 item.`);
          if (orders > 1) return fail(`${orders} orders were made for 1 item in stock.`);
          return orders === 1 ? pass() : fail("No order was made at all; one buyer should get the item.");
        } finally {
          await sql("UPDATE products SET stock = 50 WHERE id = $1", [LAST_ITEM]);
          for (const b of buyers) await emptyCart(b.session);
        }
      },
    },
    {
      title: "Three identical checkout requests with one Idempotency-Key create one order",
      hint: "Save the Idempotency-Key in a table with a unique constraint before creating the order; a repeat returns the first result.",
      async run() {
        const checker = await loginAs("checker");
        await emptyCart(checker);
        await addToCart(checker, PLENTY);
        const before = await lastOrderId();
        const key = crypto.randomUUID();
        await allAtOnce(3, () => placeOrder(checker, CHECKER_ADDRESS, key, 60000));
        await emptyCart(checker);
        const orders = await newOrders(before);
        return orders === 1 ? pass() : fail(`${orders} orders were made from one key.`);
      },
    },
    {
      title: "If the payment provider fails mid-checkout, no half order is left and the stock is put back",
      hint: "Wrap stock, order and payment-order creation in one transaction (or undo them on error), so a failure leaves nothing behind.",
      async run() {
        const checker = await loginAs("checker");
        await emptyCart(checker);
        await addToCart(checker, PLENTY);
        const stockBefore = await stockOf(PLENTY);
        const before = await lastOrderId();
        await mockPost("/razorpay/mode", { failOrders: true });
        let status: number;
        try {
          status = (await placeOrder(checker, CHECKER_ADDRESS)).status;
        } finally {
          await mockPost("/razorpay/mode", { failOrders: false });
          await emptyCart(checker);
        }
        if (status < 400) return fail(`The order succeeded (status ${status}) even though the payment provider was down.`);
        const left = await newOrders(before);
        const stockAfter = await stockOf(PLENTY);
        if (left) return fail(`${left} half-made order(s) were left in the database.`);
        return stockAfter === stockBefore ? pass() : fail(`Stock went from ${stockBefore} to ${stockAfter} for an order that failed.`);
      },
    },
  ],
};

export default check;
