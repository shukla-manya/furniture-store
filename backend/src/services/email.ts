import nodemailer from "nodemailer";
import { env } from "../config/env.js";

let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter | null {
  if (!env.smtpHost) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      auth: env.smtpUser ? { user: env.smtpUser, pass: env.smtpPass } : undefined,
    });
  }
  return transporter;
}

export function isEmailConfigured(): boolean {
  return Boolean(env.smtpHost);
}

export async function sendMail(options: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}): Promise<boolean> {
  const transport = getTransporter();
  if (!transport) return false;
  try {
    await transport.sendMail({
      from: env.emailFrom,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html ?? options.text,
    });
    return true;
  } catch {
    return false;
  }
}

type OrderSnapshot = {
  _id: unknown;
  total: number;
  estimatedDelivery?: Date;
  items?: Array<{ name: string; quantity: number }>;
  address?: { name: string; line1: string; city: string; state: string; pincode: string };
};

export async function sendPasswordResetEmail(to: string, resetLink: string, name: string): Promise<boolean> {
  return sendMail({
    to,
    subject: "Reset your password",
    text: `Hi ${name}, open this link to reset your password: ${resetLink}`,
    html: `<p>Hi ${name},</p><p><a href="${resetLink}">Reset your password</a></p><p>Or copy: ${resetLink}</p>`,
  });
}

export async function sendOrderConfirmedEmail(
  order: OrderSnapshot,
  to: string,
  name: string
): Promise<boolean> {
  const orderId = String(order._id);
  const total = order.total;
  const est = order.estimatedDelivery
    ? new Date(order.estimatedDelivery).toLocaleDateString("en-IN", { dateStyle: "medium" })
    : "—";
  return sendMail({
    to,
    subject: `Order confirmed #${orderId.slice(-8)}`,
    text: `Hi ${name}, your order has been confirmed. Order ID: ${orderId}. Total: ₹${total}. Estimated delivery: ${est}.`,
    html: `<p>Hi ${name},</p><p>Your order has been confirmed.</p><p><strong>Order ID:</strong> ${orderId}</p><p><strong>Total:</strong> ₹${total}</p><p><strong>Estimated delivery:</strong> ${est}</p>`,
  });
}

export async function sendOrderStatusEmail(
  order: OrderSnapshot,
  to: string,
  name: string,
  status: "shipped" | "delivered" | "cancelled"
): Promise<boolean> {
  const orderId = String(order._id);
  const subjects: Record<string, string> = {
    shipped: `Order shipped #${orderId.slice(-8)}`,
    delivered: `Order delivered #${orderId.slice(-8)}`,
    cancelled: `Order cancelled #${orderId.slice(-8)}`,
  };
  const messages: Record<string, string> = {
    shipped: `Your order has been shipped and is on its way.`,
    delivered: `Your order has been delivered. Thank you for shopping with us!`,
    cancelled: `Your order has been cancelled.`,
  };
  const subject = subjects[status];
  const msg = messages[status];
  return sendMail({
    to,
    subject,
    text: `Hi ${name}, ${msg} Order ID: ${orderId}.`,
    html: `<p>Hi ${name},</p><p>${msg}</p><p><strong>Order ID:</strong> ${orderId}</p>`,
  });
}
