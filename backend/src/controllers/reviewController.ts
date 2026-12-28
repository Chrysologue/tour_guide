import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import { Review } from '../models/Review.js';

// Same rules as the "Laisser un avis" form on the website
const LIMITS = {
  nameMin: 2,
  nameMax: 100,
  emailMax: 254,
  commentMin: 10,
  commentMax: 1000,
  listMax: 100,
};
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// What visitors may see of a review. The email is private: it is never sent to the public site.
const PUBLIC_FIELDS = 'customerName rating comment circuitId createdAt';

// Reads a query-string integer safely (plain strings only), clamped to [min, max]
function readPositiveInt(value: unknown, fallback: number, min: number, max: number): number {
  const parsed = typeof value === 'string' ? Number.parseInt(value, 10) : NaN;
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

type ReviewInput =
  | { data: { circuitId: string | null; customerName: string; email: string; rating: number; comment: string } }
  | { error: string };

// Checks what the visitor sent. Only these fields are ever taken from the request.
function parseReviewInput(body: any): ReviewInput {
  const input = body ?? {};

  const customerName = typeof input.customerName === 'string' ? input.customerName.trim() : '';
  if (customerName.length < LIMITS.nameMin || customerName.length > LIMITS.nameMax) {
    return { error: 'Veuillez indiquer votre nom.' };
  }

  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  if (!EMAIL_PATTERN.test(email) || email.length > LIMITS.emailMax) {
    return { error: 'Veuillez indiquer une adresse email valide.' };
  }

  const rating = typeof input.rating === 'number' || typeof input.rating === 'string' ? Number(input.rating) : NaN;
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { error: 'La note doit être comprise entre 1 et 5.' };
  }

  const comment = typeof input.comment === 'string' ? input.comment.trim() : '';
  if (comment.length < LIMITS.commentMin || comment.length > LIMITS.commentMax) {
    return { error: `Votre message doit contenir entre ${LIMITS.commentMin} et ${LIMITS.commentMax} caractères.` };
  }

  let circuitId: string | null = null;
  if (input.circuitId !== undefined && input.circuitId !== null && input.circuitId !== '') {
    if (typeof input.circuitId !== 'string' || !isValidObjectId(input.circuitId)) {
      return { error: 'Circuit invalide.' };
    }
    circuitId = input.circuitId;
  }

  return { data: { circuitId, customerName, email, rating, comment } };
}

// --- PUBLIC CONTROLLERS ---

// Approved reviews, newest first (optionally only those of one circuit).
// Query: ?limit=3&page=1  &circuitId=<id>
// The answer is a plain list. Without ?limit, up to 100 reviews are returned.
// The reviewer's email is never included.
export const getPublicReviews = async (req: Request, res: Response) => {
  try {
    const { circuitId } = req.query;
    const filter: any = { status: 'approved' };

    if (circuitId !== undefined) {
      if (typeof circuitId !== 'string' || !isValidObjectId(circuitId)) {
        return res.status(400).json({ error: 'Circuit invalide.' });
      }
      filter.circuitId = circuitId;
    }

    const page = readPositiveInt(req.query.page, 1, 1, 100000);
    const limit = readPositiveInt(req.query.limit, LIMITS.listMax, 1, LIMITS.listMax);

    const reviews = await Review.find(filter)
      .select(PUBLIC_FIELDS)
      .sort({ createdAt: -1, _id: -1 }) // _id keeps the order stable between pages
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return res.status(200).json(reviews);
  } catch (err: any) {
    console.error('Reviews list error:', err);
    return res.status(500).json({ error: 'Erreur serveur.' });
  }
};

// Submit a new review (Public - defaults to 'pending' status)
export const createReview = async (req: Request, res: Response) => {
  try {
    const parsed = parseReviewInput(req.body);
    if ('error' in parsed) {
      return res.status(400).json({ error: parsed.error });
    }

    await new Review({
      ...parsed.data,
      status: 'pending', // Requires admin approval
    }).save();

    return res.status(201).json({ message: 'Review submitted successfully and is pending approval' });
  } catch (err: any) {
    console.error('Review creation error:', err);
    return res.status(500).json({ error: "Une erreur est survenue. Veuillez réessayer." });
  }
};

// --- ADMIN CONTROLLERS ---

// Get all reviews (Admin can see pending, approved, and rejected)
export const adminGetAllReviews = async (req: Request, res: Response) => {
  try {
    const reviews = await Review.find({}).sort({ createdAt: -1 });
    return res.status(200).json(reviews);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
};

// Update review status (approve, reject)
export const updateReviewStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['pending', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status value' });
    }

    const updatedReview = await Review.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true }
    );

    if (!updatedReview) {
      return res.status(404).json({ error: 'Review not found' });
    }

    return res.status(200).json({ message: 'Review status updated', review: updatedReview });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
};

// Delete a review
export const deleteReview = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const deletedReview = await Review.findByIdAndDelete(id);

    if (!deletedReview) {
      return res.status(404).json({ error: 'Review not found' });
    }

    return res.status(200).json({ message: 'Review deleted successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
};