import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IWebhookEvent extends Document {
  eventId: string;
  event: string;
  processedAt: Date;
}

const webhookEventSchema = new Schema<IWebhookEvent>(
  {
    eventId: { type: String, required: true, unique: true },
    event: { type: String, required: true },
    processedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

export const WebhookEvent: Model<IWebhookEvent> =
  mongoose.models.WebhookEvent ?? mongoose.model<IWebhookEvent>("WebhookEvent", webhookEventSchema);
