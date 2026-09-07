import { Schema, model } from "mongoose";

// List-style CMS content, same shape/conventions as Promotion — name/quote
// are the only required fields; a photo is a nice-to-have the storefront
// falls back gracefully without (an initial-letter avatar, same idea as the
// account menu's own no-photo fallback).
export interface ITestimonial {
  name: string;
  quote: string;
  rating: number;
  photo?: string;
  isActive: boolean;
  sortOrder: number;
}

const testimonialSchema = new Schema<ITestimonial>(
  {
    name: { type: String, required: true, trim: true },
    quote: { type: String, required: true, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5, default: 5 },
    photo: { type: String },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

testimonialSchema.index({ isActive: 1, sortOrder: 1 });

export const Testimonial = model<ITestimonial>("Testimonial", testimonialSchema);
