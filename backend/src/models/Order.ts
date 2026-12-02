import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IOrderAddress {
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface IOrderDelivery {
  id: string;
  label: string;
  price: number;
  days: string;
}

export interface IOrderItem {
  productId: string;
  slug: string;
  name: string;
  price: number;
  quantity: number;
}

export type OrderStatus = "pending" | "confirmed" | "failed" | "shipped" | "delivered" | "cancelled" | "refunded";

export interface IOrder extends Document {
  userId: mongoose.Types.ObjectId;
  status: OrderStatus;
  address: IOrderAddress;
  deliveryOption: IOrderDelivery;
  items: IOrderItem[];
  subtotal: number;
  tax: number;
  deliveryFee: number;
  discount: number;
  total: number;
  couponCode?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  estimatedDelivery?: Date;
  couponUsageRecorded?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const orderAddressSchema = new Schema<IOrderAddress>(
  {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    line1: { type: String, required: true },
    line2: { type: String },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
  },
  { _id: false }
);

const orderDeliverySchema = new Schema<IOrderDelivery>(
  { id: String, label: String, price: Number, days: String },
  { _id: false }
);

const orderItemSchema = new Schema<IOrderItem>(
  {
    productId: { type: String, required: true },
    slug: { type: String, required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true },
  },
  { _id: false }
);

const orderSchema = new Schema<IOrder>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: ["pending", "confirmed", "failed", "shipped", "delivered", "cancelled", "refunded"], default: "pending" },
    address: { type: orderAddressSchema, required: true },
    deliveryOption: { type: orderDeliverySchema, required: true },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true },
    tax: { type: Number, required: true },
    deliveryFee: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    total: { type: Number, required: true },
    couponCode: { type: String },
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },
    estimatedDelivery: { type: Date },
    couponUsageRecorded: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Order: Model<IOrder> =
  mongoose.models.Order ?? mongoose.model<IOrder>("Order", orderSchema);
