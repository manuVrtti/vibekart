import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { OrderSchema, validate } from "@/lib/validate";
import { createOrderFromCart, CheckoutError } from "@/lib/checkout";

// Places an order from the cart: { addressId, couponCode? }
export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });

  const { data, error } = validate(OrderSchema, await req.json());
  if (error || !data) return NextResponse.json({ error }, { status: 400 });

  try {
    const order = await createOrderFromCart(user, data.addressId, data.couponCode);
    return NextResponse.json(order, { status: 201 });
  } catch (err) {
    if (err instanceof CheckoutError) return NextResponse.json({ error: err.message }, { status: 409 });
    throw err;
  }
}
