// Dodo Payments calls this address after a payment or a refund. Add it there as https://onsolved.com/api/dodo
import type { NextApiRequest, NextApiResponse } from "next";
import { mode, verify } from "../../lib/dodo";
import { paymentEvent } from "../../lib/products";
// The signature covers the exact bytes that were sent, so the body is read before anything parses it.
export const config = { api: { bodyParser: false } };
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (mode === "off" || req.method !== "POST") return res.status(404).end();
  try {
    const parts: Buffer[] = [];
    let size = 0;
    for await (const part of req) {
      parts.push(part);
      if ((size += part.length) > 500000) return res.status(413).end();
    }
    const event = verify(req.headers, Buffer.concat(parts).toString("utf8"));
    if (!event) return res.status(401).end();
    await paymentEvent(event);
    res.status(200).json({ received: true });
  } catch (e) {
    // Anything but a success makes them send it again later.
    console.warn("Dodo Payments message", (e as Error).message);
    res.status(500).end();
  }
}
