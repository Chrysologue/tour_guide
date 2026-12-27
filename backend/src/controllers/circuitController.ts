import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import { Circuit, CIRCUIT_TAGS } from '../models/Circuit.js';
import type { CircuitTag } from '../models/Circuit.js';
import { Media } from '../models/Media.js';

/* ------------------------------------------------------------------ */
/* Limits and helpers                                                  */
/* ------------------------------------------------------------------ */

const LIMITS = {
  title: 120,
  summary: 300,
  description: 8000,
  location: 80,
  maxDurationDays: 120,
  stopsMax: 20,
  stopLength: 80,
  highlightsMax: 20,
  highlightLength: 200,
  includedMax: 30,
  includedLength: 200,
  itineraryMax: 60,
  dayTitle: 120,
  dayDescription: 1500,
  galleryMax: 30,
};

// What a circuit needs before it can be published
const PUBLISH_REQUIREMENTS: { label: string; isMet: (circuit: any) => boolean }[] = [
  { label: 'image de couverture', isMet: (c) => Boolean(c.coverImage) },
  { label: 'résumé', isMet: (c) => Boolean(c.summary) },
  { label: 'description', isMet: (c) => Boolean(c.description) },
  { label: 'lieu', isMet: (c) => Boolean(c.location) },
  { label: 'durée', isMet: (c) => c.durationDays >= 1 },
];

function missingForPublish(circuit: any): string[] {
  return PUBLISH_REQUIREMENTS.filter((rule) => !rule.isMet(circuit)).map((rule) => rule.label);
}

// "Île Sainte-Marie" -> "ile-sainte-marie"
function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Reads a query-string integer safely (plain strings only), clamped to [min, max]
function readPositiveInt(value: unknown, fallback: number, min: number, max: number): number {
  const parsed = typeof value === 'string' ? Number.parseInt(value, 10) : NaN;
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

function isDuplicateKeyError(err: any): boolean {
  return err?.code === 11000;
}

// A slug that is not used yet: "nosy-be", then "nosy-be-2", "nosy-be-3"...
async function buildUniqueSlug(base: string): Promise<string> {
  let candidate = base;
  let suffix = 2;
  while (await Circuit.exists({ slug: candidate })) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

// Media (cover or gallery photo) as sent to the public site
function toMediaRef(media: any) {
  if (!media || typeof media !== 'object' || !media.url) return null;
  return { _id: media._id, url: media.url, type: media.type, altText: media.altText ?? '' };
}

// What a circuit card needs (list pages)
function toCard(circuit: any) {
  return {
    _id: circuit._id,
    title: circuit.title,
    slug: circuit.slug,
    summary: circuit.summary,
    location: circuit.location,
    durationDays: circuit.durationDays,
    stops: circuit.stops ?? [],
    tags: circuit.tags ?? [],
    isFeatured: circuit.isFeatured,
    coverImage: toMediaRef(circuit.coverImage),
  };
}

/* ------------------------------------------------------------------ */
/* Input validation (admin forms)                                      */
/* ------------------------------------------------------------------ */

type ListResult = { list: string[] } | { error: string };

function cleanList(value: unknown, label: string, maxItems: number, maxLength: number): ListResult {
  if (!Array.isArray(value)) return { error: `${label} doit être une liste.` };

  const list: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') return { error: `${label} ne peut contenir que du texte.` };
    const text = item.trim();
    if (!text) continue; // ignore empty lines
    if (text.length > maxLength) {
      return { error: `${label} : chaque élément est limité à ${maxLength} caractères.` };
    }
    list.push(text);
  }

  if (list.length > maxItems) return { error: `${label} : maximum ${maxItems} éléments.` };
  return { list };
}

type ItineraryResult =
  | { itinerary: { dayStart: number; dayEnd: number | null; title: string; description: string }[] }
  | { error: string };

function cleanItinerary(value: unknown): ItineraryResult {
  if (!Array.isArray(value)) return { error: "L'itinéraire doit être une liste." };
  if (value.length > LIMITS.itineraryMax) {
    return { error: `L'itinéraire est limité à ${LIMITS.itineraryMax} étapes.` };
  }

  const days: { dayStart: number; dayEnd: number | null; title: string; description: string }[] = [];

  for (const raw of value) {
    if (!raw || typeof raw !== 'object') return { error: "Une étape de l'itinéraire est invalide." };
    const { dayStart, dayEnd, title, description } = raw as Record<string, unknown>;

    const start = Number(dayStart);
    if (!Number.isInteger(start) || start < 1 || start > 365) {
      return { error: "Le jour de début d'une étape est invalide." };
    }

    let end: number | null = null;
    if (dayEnd !== undefined && dayEnd !== null && dayEnd !== '') {
      const endNumber = Number(dayEnd);
      if (!Number.isInteger(endNumber) || endNumber < start || endNumber > 365) {
        return { error: "Le jour de fin d'une étape est invalide." };
      }
      if (endNumber > start) end = endNumber; // same day as the start = a single day
    }

    const dayTitle = typeof title === 'string' ? title.trim() : '';
    if (!dayTitle || dayTitle.length > LIMITS.dayTitle) {
      return { error: `Chaque étape doit avoir un titre (maximum ${LIMITS.dayTitle} caractères).` };
    }

    const dayDescription = typeof description === 'string' ? description.trim() : '';
    if (dayDescription.length > LIMITS.dayDescription) {
      return { error: `La description d'une étape est limitée à ${LIMITS.dayDescription} caractères.` };
    }

    days.push({ dayStart: start, dayEnd: end, title: dayTitle, description: dayDescription });
  }

  days.sort((a, b) => a.dayStart - b.dayStart);
  return { itinerary: days };
}

type ParseResult = { data: Record<string, any> } | { error: string };

// Reads and checks the request body. Only the fields below are ever taken from it,
// so nothing else (like _id or createdAt) can be written by the client.
function parseCircuitInput(body: any, requireTitle: boolean): ParseResult {
  const input = body ?? {};
  const data: Record<string, any> = {};

  // Plain text fields
  const textFields: [string, string, number][] = [
    ['title', 'Le titre', LIMITS.title],
    ['summary', 'Le résumé', LIMITS.summary],
    ['description', 'La description', LIMITS.description],
    ['location', 'Le lieu', LIMITS.location],
  ];
  for (const [key, label, max] of textFields) {
    if (input[key] === undefined) continue;
    if (typeof input[key] !== 'string') return { error: `${label} doit être un texte.` };
    const value = input[key].trim();
    if (value.length > max) return { error: `${label} ne doit pas dépasser ${max} caractères.` };
    data[key] = value;
  }
  if ((requireTitle && !data.title) || data.title === '') {
    return { error: 'Le titre est obligatoire.' };
  }

  // Optional custom slug (otherwise generated from the title when creating)
  if (input.slug !== undefined && input.slug !== '') {
    const slug = typeof input.slug === 'string' ? slugify(input.slug) : '';
    if (!slug) return { error: "L'adresse (slug) est invalide." };
    data.slug = slug;
  }

  // Numbers
  if (input.durationDays !== undefined) {
    const days = input.durationDays === '' || input.durationDays === null ? 0 : Number(input.durationDays);
    if (!Number.isInteger(days) || days < 0 || days > LIMITS.maxDurationDays) {
      return { error: `La durée doit être un nombre de jours entre 0 et ${LIMITS.maxDurationDays}.` };
    }
    data.durationDays = days;
  }
  if (input.sortOrder !== undefined) {
    const order = input.sortOrder === '' || input.sortOrder === null ? 0 : Number(input.sortOrder);
    if (!Number.isInteger(order)) return { error: "L'ordre d'affichage doit être un nombre entier." };
    data.sortOrder = order;
  }

  // Booleans
  for (const key of ['isFeatured', 'isPublished'] as const) {
    if (input[key] === undefined) continue;
    if (typeof input[key] !== 'boolean') return { error: `${key} doit être vrai ou faux.` };
    data[key] = input[key];
  }

  // Lists of text
  const lists: [string, string, number, number][] = [
    ['stops', 'Les étapes du trajet', LIMITS.stopsMax, LIMITS.stopLength],
    ['highlights', 'Les points forts', LIMITS.highlightsMax, LIMITS.highlightLength],
    ['included', 'La liste « inclus »', LIMITS.includedMax, LIMITS.includedLength],
    ['notIncluded', 'La liste « non inclus »', LIMITS.includedMax, LIMITS.includedLength],
  ];
  for (const [key, label, maxItems, maxLength] of lists) {
    if (input[key] === undefined) continue;
    const result = cleanList(input[key], label, maxItems, maxLength);
    if ('error' in result) return { error: result.error };
    data[key] = result.list;
  }

  // Day-by-day program
  if (input.itinerary !== undefined) {
    const result = cleanItinerary(input.itinerary);
    if ('error' in result) return { error: result.error };
    data.itinerary = result.itinerary;
  }

  // Themes
  if (input.tags !== undefined) {
    if (!Array.isArray(input.tags)) return { error: 'Les thèmes doivent être une liste.' };
    const tags = [...new Set(input.tags)];
    if (!tags.every((tag) => CIRCUIT_TAGS.includes(tag as CircuitTag))) {
      return { error: 'Un thème est invalide.' };
    }
    data.tags = tags;
  }

  // Images (existence is checked separately, see validateMediaRefs)
  if (input.coverImage !== undefined) {
    if (input.coverImage === null || input.coverImage === '') {
      data.coverImage = null;
    } else if (typeof input.coverImage === 'string' && isValidObjectId(input.coverImage)) {
      data.coverImage = input.coverImage;
    } else {
      return { error: "L'image de couverture est invalide." };
    }
  }
  if (input.gallery !== undefined) {
    if (!Array.isArray(input.gallery)) return { error: 'La galerie doit être une liste.' };
    const ids = [...new Set(input.gallery)];
    if (ids.length > LIMITS.galleryMax) {
      return { error: `La galerie est limitée à ${LIMITS.galleryMax} médias.` };
    }
    if (!ids.every((id) => typeof id === 'string' && isValidObjectId(id))) {
      return { error: 'La galerie contient un média invalide.' };
    }
    data.gallery = ids;
  }

  return { data };
}

// Checks that the chosen cover and gallery really exist and belong to the "circuit" category
async function validateMediaRefs(data: Record<string, any>): Promise<string | null> {
  if (data.coverImage) {
    const cover = await Media.exists({ _id: data.coverImage, category: 'circuit', type: 'image' });
    if (!cover) return "L'image de couverture doit être une image de la catégorie Circuit.";
  }

  if (data.gallery && data.gallery.length > 0) {
    const found = await Media.countDocuments({ _id: { $in: data.gallery }, category: 'circuit' });
    if (found !== data.gallery.length) {
      return 'La galerie contient un média introuvable ou qui n’est pas de la catégorie Circuit.';
    }
  }

  return null;
}

/* ------------------------------------------------------------------ */
/* PUBLIC CONTROLLERS                                                  */
/* ------------------------------------------------------------------ */

// Paginated list of published circuits (cards).
// Query: ?page=1&limit=9  &tag=<theme>  &featured=true  &exclude=<slug>
// Response: { circuits, page, pageSize, total, hasMore }
export const getPublishedCircuits = async (req: Request, res: Response) => {
  try {
    const page = readPositiveInt(req.query.page, 1, 1, 100000);
    const limit = readPositiveInt(req.query.limit, 9, 1, 24);

    // Only plain strings are accepted from the query string (no NoSQL operators)
    const filter: any = { isPublished: true };

    const { tag, featured, exclude } = req.query;
    if (typeof tag === 'string' && tag) {
      if (!CIRCUIT_TAGS.includes(tag as CircuitTag)) {
        return res.status(400).json({ error: 'Thème invalide.' });
      }
      filter.tags = tag;
    }
    if (featured === 'true') filter.isFeatured = true;
    if (typeof exclude === 'string' && exclude) filter.slug = { $ne: exclude.toLowerCase() };

    const [circuits, total] = await Promise.all([
      Circuit.find(filter)
        .sort({ sortOrder: 1, createdAt: -1, _id: 1 }) // _id keeps the order stable between pages
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('coverImage', 'url type altText')
        .lean(),
      Circuit.countDocuments(filter),
    ]);

    return res.status(200).json({
      circuits: circuits.map(toCard),
      page,
      pageSize: limit,
      total,
      hasMore: page * limit < total,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
};

// One published circuit, with all its details
export const getCircuitBySlug = async (req: Request, res: Response) => {
  try {
    const slug = String(req.params.slug ?? '').toLowerCase();

    const circuit: any = await Circuit.findOne({ slug, isPublished: true })
      .populate('coverImage', 'url type altText')
      .lean();

    if (!circuit) {
      return res.status(404).json({ error: 'Circuit introuvable.' });
    }

    // Gallery photos, kept in the order chosen in the dashboard
    const galleryIds: string[] = (circuit.gallery ?? []).map((id: any) => String(id));
    const galleryMedia: any[] =
      galleryIds.length > 0
        ? await Media.find({ _id: { $in: galleryIds } }).select('url type altText').lean()
        : [];
    const mediaById = new Map(galleryMedia.map((media) => [String(media._id), media]));
    const gallery = galleryIds
      .map((id) => toMediaRef(mediaById.get(id)))
      .filter((media) => media !== null);

    return res.status(200).json({
      _id: circuit._id,
      title: circuit.title,
      slug: circuit.slug,
      summary: circuit.summary,
      description: circuit.description,
      location: circuit.location,
      durationDays: circuit.durationDays,
      stops: circuit.stops ?? [],
      highlights: circuit.highlights ?? [],
      itinerary: circuit.itinerary ?? [],
      included: circuit.included ?? [],
      notIncluded: circuit.notIncluded ?? [],
      tags: circuit.tags ?? [],
      coverImage: toMediaRef(circuit.coverImage),
      gallery,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
};

/* ------------------------------------------------------------------ */
/* ADMIN CONTROLLERS                                                   */
/* ------------------------------------------------------------------ */

// All circuits, drafts included, with the fields the dashboard list needs
export const adminGetAllCircuits = async (_req: Request, res: Response) => {
  try {
    const circuits: any[] = await Circuit.find({})
      .select('title slug location durationDays tags isPublished isFeatured sortOrder coverImage updatedAt')
      .sort({ createdAt: -1 })
      .populate('coverImage', 'url type altText')
      .lean();

    return res.status(200).json(
      circuits.map((circuit) => ({
        _id: circuit._id,
        title: circuit.title,
        slug: circuit.slug,
        location: circuit.location,
        durationDays: circuit.durationDays,
        tags: circuit.tags ?? [],
        isPublished: circuit.isPublished,
        isFeatured: circuit.isFeatured,
        sortOrder: circuit.sortOrder,
        updatedAt: circuit.updatedAt,
        coverImage: toMediaRef(circuit.coverImage),
      }))
    );
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
};

// One circuit with every field, for the dashboard editor (images as plain ids)
export const adminGetCircuit = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid id' });
    }

    const circuit = await Circuit.findById(id).lean();
    if (!circuit) {
      return res.status(404).json({ error: 'Circuit introuvable.' });
    }

    return res.status(200).json(circuit);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
};

export const createCircuit = async (req: Request, res: Response) => {
  try {
    const parsed = parseCircuitInput(req.body, true);
    if ('error' in parsed) {
      return res.status(400).json({ error: parsed.error });
    }
    const data = parsed.data;

    const mediaError = await validateMediaRefs(data);
    if (mediaError) {
      return res.status(400).json({ error: mediaError });
    }

    // Slug: an explicit one must be free, an automatic one gets a suffix if taken
    if (data.slug) {
      if (await Circuit.exists({ slug: data.slug })) {
        return res.status(409).json({ error: 'Cette adresse (slug) est déjà utilisée.' });
      }
    } else {
      const base = slugify(data.title);
      if (!base) {
        return res.status(400).json({ error: 'Le titre doit contenir au moins une lettre ou un chiffre.' });
      }
      data.slug = await buildUniqueSlug(base);
    }

    const circuit = new Circuit(data);

    if (circuit.isPublished) {
      const missing = missingForPublish(circuit);
      if (missing.length > 0) {
        return res.status(400).json({ error: `Pour publier ce circuit, complétez : ${missing.join(', ')}.` });
      }
    }

    await circuit.save();
    return res.status(201).json({ message: 'Circuit created successfully', circuit });
  } catch (err: any) {
    if (isDuplicateKeyError(err)) {
      return res.status(409).json({ error: 'Cette adresse (slug) est déjà utilisée.' });
    }
    return res.status(500).json({ error: err.message });
  }
};

// Only the fields present in the request are changed. Lists are replaced as a whole.
// The slug stays the same when the title changes, so existing links keep working;
// it only changes if a new slug is sent explicitly.
export const updateCircuit = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid id' });
    }

    const circuit = await Circuit.findById(id);
    if (!circuit) {
      return res.status(404).json({ error: 'Circuit introuvable.' });
    }

    const parsed = parseCircuitInput(req.body, false);
    if ('error' in parsed) {
      return res.status(400).json({ error: parsed.error });
    }
    const data = parsed.data;

    const mediaError = await validateMediaRefs(data);
    if (mediaError) {
      return res.status(400).json({ error: mediaError });
    }

    if (data.slug && data.slug !== circuit.slug) {
      if (await Circuit.exists({ slug: data.slug, _id: { $ne: id } })) {
        return res.status(409).json({ error: 'Cette adresse (slug) est déjà utilisée.' });
      }
    }

    circuit.set(data);

    if (circuit.isPublished) {
      const missing = missingForPublish(circuit);
      if (missing.length > 0) {
        return res.status(400).json({ error: `Pour publier ce circuit, complétez : ${missing.join(', ')}.` });
      }
    }

    await circuit.save();
    return res.status(200).json({ message: 'Circuit updated successfully', circuit });
  } catch (err: any) {
    if (isDuplicateKeyError(err)) {
      return res.status(409).json({ error: 'Cette adresse (slug) est déjà utilisée.' });
    }
    return res.status(500).json({ error: err.message });
  }
};

// Deletes the circuit only. Its images stay in Médias and can be reused.
export const deleteCircuit = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid id' });
    }

    const deleted = await Circuit.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Circuit introuvable.' });
    }

    return res.status(200).json({ message: 'Circuit deleted successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
};