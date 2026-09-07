import { Schema, model } from "mongoose";

// Just a capture list — nothing sends from this yet, but a real signup form
// needs somewhere real to write to rather than a button that does nothing.
export interface INewsletterSubscriber {
  email: string;
  subscribedAt: Date;
}

const newsletterSubscriberSchema = new Schema<INewsletterSubscriber>({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  subscribedAt: { type: Date, default: Date.now },
});

export const NewsletterSubscriber = model<INewsletterSubscriber>("NewsletterSubscriber", newsletterSubscriberSchema);
