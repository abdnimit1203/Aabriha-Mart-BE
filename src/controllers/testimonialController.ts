import { Request, Response } from "express";
import { Testimonial } from "../models/Testimonial";
import { HttpError } from "../middleware/errorHandler";

export async function listTestimonials(req: Request, res: Response) {
  const testimonials = await Testimonial.find().sort({ sortOrder: 1 });
  res.json(testimonials);
}

export async function createTestimonial(req: Request, res: Response) {
  const testimonial = await Testimonial.create(req.body);
  res.status(201).json(testimonial);
}

export async function updateTestimonial(req: Request, res: Response) {
  const testimonial = await Testimonial.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!testimonial) throw new HttpError(404, "Testimonial not found.");
  res.json(testimonial);
}

export async function deleteTestimonial(req: Request, res: Response) {
  const testimonial = await Testimonial.findByIdAndDelete(req.params.id);
  if (!testimonial) throw new HttpError(404, "Testimonial not found.");
  res.status(204).send();
}
