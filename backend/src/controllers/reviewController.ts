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

// How many reviews can be shown on the home page (chosen with "Mettre en avant" in the dashboard)
const FEATURED_MAX = 3;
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
// Query: ?limit=3&page=1  &circuitId=<id>  &featured=true (only the ones chosen for the home page)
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

    if (req.query.featured === 'true') filter.isFeatured = true;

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

// Number of reviews waiting for approval (the badge on the "Avis" menu item)
export const adminGetPendingReviewCount = async (_req: Request, res: Response) => {
  try {
    const count = await Review.countDocuments({ status: 'pending' });
    return res.status(200).json({ count });
  } catch (err: any) {
    console.error('Pending reviews count error:', err);
    return res.status(500).json({ error: 'Erreur serveur.' });
  }
};

// Update a review from the dashboard. The request can contain:
//   status:     'pending' | 'approved' | 'rejected'
//   isFeatured: true | false  (show it on the home page; up to FEATURED_MAX reviews, approved ones only)
// A review that is not approved can never stay featured.
export const updateReviewStatus = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Identifiant invalide.' });
    }

    const { status, isFeatured } = req.body ?? {};

    if (status === undefined && isFeatured === undefined) {
      return res.status(400).json({ error: 'Aucune modification demandée.' });
    }
    if (status !== undefined && !['pending', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Statut invalide.' });
    }
    if (isFeatured !== undefined && typeof isFeatured !== 'boolean') {
      return res.status(400).json({ error: 'isFeatured doit être vrai ou faux.' });
    }

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({ error: 'Avis introuvable.' });
    }

    const nextStatus = status ?? review.status;
    let nextFeatured = isFeatured ?? Boolean(review.isFeatured);

    // Only an approved review can be on the home page
    if (nextStatus !== 'approved') {
      if (isFeatured === true) {
        return res.status(400).json({ error: 'Seul un avis approuvé peut être mis en avant.' });
      }
      nextFeatured = false;
    }

    // Room left on the home page?
    if (nextFeatured && !review.isFeatured) {
      const alreadyFeatured = await Review.countDocuments({ status: 'approved', isFeatured: true, _id: { $ne: review._id } });
      if (alreadyFeatured >= FEATURED_MAX) {
        return res.status(409).json({
          error: `Vous pouvez mettre en avant ${FEATURED_MAX} avis au maximum. Retirez-en un de l’accueil d’abord.`,
        });
      }
    }

    review.status = nextStatus;
    review.isFeatured = nextFeatured;
    await review.save();

    return res.status(200).json({ message: 'Review updated', review });
  } catch (err: any) {
    console.error('Review update error:', err);
    return res.status(500).json({ error: 'Erreur serveur.' });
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