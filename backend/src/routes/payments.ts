import { Router } from "express";
import passport from "passport";
import { createOrder, verifyPaymentSignature } from "../services/razorpay.js";

const router = Router();
const jwtAuth = passport.authenticate("jwt", { session: false });

router.post("/create-order", jwtAuth, async (req, res) => {
  try {
    const { amount } = req.body as { amount?: number };
    if (typeof amount !== "number" || amount < 1) {
      res.status(400).json({ error: "Valid amount (in INR) required" });
      return;
    }
    const order = await createOrder(Math.round(amount * 100));
    res.json({ orderId: order.id, amount: order.amount, currency: order.currency });
  } catch (err) {
    res.status(500).json({ error: "Failed to create order" });
  }
});

router.post("/verify", jwtAuth, async (req, res) => {
  try {
    const { orderId, paymentId, signature } = req.body as {
      orderId?: string;
      paymentId?: string;
      signature?: string;
    };
    if (!orderId || !paymentId || !signature) {
      res.status(400).json({ error: "orderId, paymentId and signature required" });
      return;
    }
    const valid = await verifyPaymentSignature(orderId, paymentId, signature);
    if (!valid) {
      res.status(400).json({ error: "Invalid signature" });
      return;
    }
    res.json({ verified: true });
  } catch (err) {
    res.status(500).json({ error: "Verification failed" });
  }
});

export default router;
