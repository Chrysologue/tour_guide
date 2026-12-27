import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import { Inquiry, INQUIRY_STATUSES, INQUIRY_TYPES } from '../models/Inquiry.js';
import type { InquiryStatus, InquiryType } from '../models/Inquiry.js';
import { Circuit } from '../models/Circuit.js';
import { sendEmail } from '../services/emailService.js';

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9+()\-.\s]{5,30}$/;

// Returns the trimmed text if its length is within [min, max], otherwise null
function readText(value: unknown, min: number, max: number): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text.length >= min && text.length <= max ? text : null;
}

// Reads a query-string integer safely (plain strings only), clamped to [min, max]
function readPositiveInt(value: unknown, fallback: number, min: number, max: number): number {
  const parsed = typeof value === 'string' ? Number.parseInt(value, 10) : NaN;
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

// The circuit linked to an inquiry, if it still exists
function circuitRef(inquiry: any) {
  const circuit = inquiry.circuitId;
  return circuit && typeof circuit === 'object' && circuit.slug
    ? { _id: circuit._id, title: circuit.title, slug: circuit.slug }
    : null;
}

// Lightweight version for the dashboard list
function toListItem(inquiry: any) {
  return {
    _id: inquiry._id,
    type: inquiry.type,
    status: inquiry.status,
    name: inquiry.name,
    email: inquiry.email,
    subject: inquiry.subject,
    preview: String(inquiry.message ?? '').slice(0, 160),
    circuitTitle: inquiry.circuitTitle,
    circuit: circuitRef(inquiry),
    repliesCount: Array.isArray(inquiry.replies) ? inquiry.replies.length : 0,
    createdAt: inquiry.createdAt,
  };
}

// Full version for the dashboard detail view
function toDetail(inquiry: any) {
  return {
    _id: inquiry._id,
    type: inquiry.type,
    status: inquiry.status,
    name: inquiry.name,
    email: inquiry.email,
    phone: inquiry.phone ?? '',
    travelers: inquiry.travelers ?? null,
    period: inquiry.period ?? '',
    subject: inquiry.subject,
    message: inquiry.message,
    consent: inquiry.consent,
    circuitTitle: inquiry.circuitTitle,
    circuit: circuitRef(inquiry),
    replies: inquiry.replies ?? [],
    createdAt: inquiry.createdAt,
    updatedAt: inquiry.updatedAt,
  };
}

/* ------------------------------------------------------------------ */
/* PUBLIC CONTROLLERS                                                  */
/* ------------------------------------------------------------------ */

// Contact message or quote request ("Demander un devis").
// Contact: { name, email, phone?, subject, message }
// Quote:   { type: 'quote', circuitId, name, email, phone?, travelers?, period?, message, consent: true }
// Every form also carries a hidden field called "website", which real visitors never fill in.
export const createInquiry = async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};

    // Spam trap: bots fill every field. Pretend it worked, but save nothing.
    if (typeof body.website === 'string' && body.website.trim() !== '') {
      return res.status(201).json({ message: 'Inquiry submitted successfully' });
    }

    const type: InquiryType = body.type === 'quote' ? 'quote' : 'contact';

    const name = readText(body.name, 2, 100);
    if (!name) {
      return res.status(400).json({ error: 'Veuillez indiquer votre nom.' });
    }

    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
      return res.status(400).json({ error: 'Veuillez indiquer une adresse email valide.' });
    }

    const message = readText(body.message, 10, 3000);
    if (!message) {
      return res.status(400).json({ error: 'Votre message doit contenir entre 10 et 3000 caractères.' });
    }

    let phone = '';
    if (typeof body.phone === 'string' && body.phone.trim() !== '') {
      phone = body.phone.trim();
      if (!PHONE_PATTERN.test(phone)) {
        return res.status(400).json({ error: 'Le numéro de téléphone est invalide.' });
      }
    }

    // Circuit the request is about (required for a quote request)
    let circuitId: string | null = null;
    let circuitTitle = '';
    if (body.circuitId !== undefined && body.circuitId !== null && body.circuitId !== '') {
      if (typeof body.circuitId === 'string' && isValidObjectId(body.circuitId)) {
        const circuit = await Circuit.findOne({ _id: body.circuitId, isPublished: true }).select('title');
        if (circuit) {
          circuitId = String(circuit._id);
          circuitTitle = circuit.title;
        }
      }
    }
    if (type === 'quote' && !circuitId) {
      return res.status(400).json({ error: 'Ce circuit est introuvable.' });
    }

    // Subject: typed by the visitor on the contact form, generated for a quote request
    let subject: string | null;
    if (type === 'quote') {
      subject = `Demande de devis : ${circuitTitle}`.slice(0, 150);
    } else {
      subject = readText(body.subject, 3, 150);
      if (!subject) {
        return res.status(400).json({ error: 'Veuillez indiquer un sujet (3 à 150 caractères).' });
      }
    }

    // Quote-only fields
    let travelers: number | null = null;
    let period = '';
    if (type === 'quote') {
      if (body.consent !== true) {
        return res.status(400).json({
          error: 'Veuillez accepter que vos données soient utilisées pour répondre à votre demande.',
        });
      }

      if (body.travelers !== undefined && body.travelers !== null && body.travelers !== '') {
        const count = Number(body.travelers);
        if (!Number.isInteger(count) || count < 1 || count > 50) {
          return res.status(400).json({ error: 'Le nombre de voyageurs doit être compris entre 1 et 50.' });
        }
        travelers = count;
      }

      if (typeof body.period === 'string' && body.period.trim() !== '') {
        const text = readText(body.period, 1, 100);
        if (!text) {
          return res.status(400).json({ error: 'La période souhaitée est trop longue (100 caractères maximum).' });
        }
        period = text;
      }
    }

    await Inquiry.create({
      type,
      circuitId,
      circuitTitle,
      name,
      email,
      phone,
      travelers,
      period,
      subject,
      message,
      consent: body.consent === true,
      status: 'new',
    });

    // The saved record is not returned to the public
    return res.status(201).json({ message: 'Inquiry submitted successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
};

/* ------------------------------------------------------------------ */
/* ADMIN CONTROLLERS                                                   */
/* ------------------------------------------------------------------ */

// Number of new (unread) inquiries, for the notification bell
export const adminGetUnreadCount = async (_req: Request, res: Response) => {
  try {
    const count = await Inquiry.countDocuments({ status: 'new' });
    return res.status(200).json({ count });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
};

// Paginated list for the dashboard. Query: ?page=1&limit=20  &status=new  &type=quote
// Response: { inquiries, counts: { new, read, replied, archived }, page, pageSize, total, hasMore }
export const adminGetAllInquiries = async (req: Request, res: Response) => {
  try {
    const page = readPositiveInt(req.query.page, 1, 1, 100000);
    const limit = readPositiveInt(req.query.limit, 20, 1, 50);

    const filter: any = {};
    const { status, type } = req.query;

    if (typeof status === 'string' && status) {
      if (!INQUIRY_STATUSES.includes(status as InquiryStatus)) {
        return res.status(400).json({ error: 'Invalid status value' });
      }
      filter.status = status;
    }
    if (typeof type === 'string' && type) {
      if (!INQUIRY_TYPES.includes(type as InquiryType)) {
        return res.status(400).json({ error: 'Invalid type value' });
      }
      filter.type = type;
    }

    const [inquiries, total, statusGroups] = await Promise.all([
      Inquiry.find(filter)
        .sort({ createdAt: -1, _id: 1 }) // _id keeps the order stable between pages
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('circuitId', 'title slug')
        .lean(),
      Inquiry.countDocuments(filter),
      Inquiry.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);

    // Totals per status (ignoring the current filter), for the dashboard tabs
    const counts: Record<string, number> = { new: 0, read: 0, replied: 0, archived: 0 };
    statusGroups.forEach((group) => {
      if (group._id in counts) counts[group._id] = group.count;
    });

    return res.status(200).json({
      inquiries: inquiries.map(toListItem),
      counts,
      page,
      pageSize: limit,
      total,
      hasMore: page * limit < total,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
};

// One inquiry with its replies
export const adminGetInquiry = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid id' });
    }

    const inquiry = await Inquiry.findById(id).populate('circuitId', 'title slug').lean();
    if (!inquiry) {
      return res.status(404).json({ error: 'Inquiry not found' });
    }

    return res.status(200).json(toDetail(inquiry));
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
};

// Update inquiry status (new, read, replied, archived)
export const updateInquiryStatus = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid id' });
    }

    const status = req.body?.status;
    if (typeof status !== 'string' || !INQUIRY_STATUSES.includes(status as InquiryStatus)) {
      return res.status(400).json({ error: 'Invalid status value' });
    }

    const updatedInquiry = await Inquiry.findByIdAndUpdate(id, { status }, { new: true, runValidators: true });

    if (!updatedInquiry) {
      return res.status(404).json({ error: 'Inquiry not found' });
    }

    return res.status(200).json({ message: 'Inquiry status updated', status: updatedInquiry.status });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
};

// Reply to the visitor: the answer is sent to their email address and kept in the inquiry.
// Body: { subject, message }. If the email cannot be sent, nothing is saved.
export const replyToInquiry = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid id' });
    }

    const subject = readText(req.body?.subject, 3, 150);
    if (!subject || /[\r\n]/.test(subject)) {
      return res.status(400).json({ error: "L'objet doit contenir entre 3 et 150 caractères, sur une seule ligne." });
    }

    const message = readText(req.body?.message, 1, 5000);
    if (!message) {
      return res.status(400).json({ error: 'Votre réponse doit contenir entre 1 et 5000 caractères.' });
    }

    const inquiry = await Inquiry.findById(id);
    if (!inquiry) {
      return res.status(404).json({ error: 'Inquiry not found' });
    }

    // The visitor's original message is quoted under the answer, for context
    const sentOn = new Date(inquiry.createdAt).toLocaleDateString('fr-FR');
    const quoted = inquiry.message
      .slice(0, 1000)
      .split('\n')
      .map((line) => `> ${line}`)
      .join('\n');
    const text = `${message}\n\n---\nVotre message du ${sentOn} :\n${quoted}`;

    let mode: 'smtp' | 'console';
    try {
      ({ mode } = await sendEmail({ to: inquiry.email, subject, text }));
    } catch (err: any) {
      console.error('Email sending failed:', err?.message);
      return res.status(502).json({
        error: "L'email n'a pas pu être envoyé. Vérifiez la configuration de l'email puis réessayez.",
      });
    }

    inquiry.replies.push({
      subject,
      message,
      sentBy: req.admin?.email ?? '',
      sentAt: new Date(),
    });
    inquiry.status = 'replied';
    await inquiry.save();

    return res.status(200).json({
      message: 'Reply sent',
      delivered: mode === 'smtp', // false in test mode (email only printed in the terminal)
      status: inquiry.status,
      replies: inquiry.replies,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
};

// Delete an inquiry
export const deleteInquiry = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid id' });
    }

    const deletedInquiry = await Inquiry.findByIdAndDelete(id);

    if (!deletedInquiry) {
      return res.status(404).json({ error: 'Inquiry not found' });
    }

    return res.status(200).json({ message: 'Inquiry deleted successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
};