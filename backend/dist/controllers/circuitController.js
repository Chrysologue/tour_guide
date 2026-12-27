"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteCircuit = exports.updateCircuit = exports.createCircuit = exports.adminGetCircuit = exports.adminGetAllCircuits = exports.getCircuitBySlug = exports.getPublishedCircuits = void 0;
const mongoose_1 = require("mongoose");
const Circuit_js_1 = require("../models/Circuit.js");
const Media_js_1 = require("../models/Media.js");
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
const PUBLISH_REQUIREMENTS = [
    { label: 'image de couverture', isMet: (c) => Boolean(c.coverImage) },
    { label: 'résumé', isMet: (c) => Boolean(c.summary) },
    { label: 'description', isMet: (c) => Boolean(c.description) },
    { label: 'lieu', isMet: (c) => Boolean(c.location) },
    { label: 'durée', isMet: (c) => c.durationDays >= 1 },
];
function missingForPublish(circuit) {
    return PUBLISH_REQUIREMENTS.filter((rule) => !rule.isMet(circuit)).map((rule) => rule.label);
}
// "Île Sainte-Marie" -> "ile-sainte-marie"
function slugify(text) {
    return text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}
// Reads a query-string integer safely (plain strings only), clamped to [min, max]
function readPositiveInt(value, fallback, min, max) {
    const parsed = typeof value === 'string' ? Number.parseInt(value, 10) : NaN;
    if (!Number.isFinite(parsed))
        return fallback;
    return Math.min(Math.max(parsed, min), max);
}
function isDuplicateKeyError(err) {
    return err?.code === 11000;
}
// A slug that is not used yet: "nosy-be", then "nosy-be-2", "nosy-be-3"...
async function buildUniqueSlug(base) {
    let candidate = base;
    let suffix = 2;
    while (await Circuit_js_1.Circuit.exists({ slug: candidate })) {
        candidate = `${base}-${suffix}`;
        suffix += 1;
    }
    return candidate;
}
// Media (cover or gallery photo) as sent to the public site
function toMediaRef(media) {
    if (!media || typeof media !== 'object' || !media.url)
        return null;
    return { _id: media._id, url: media.url, type: media.type, altText: media.altText ?? '' };
}
// What a circuit card needs (list pages)
function toCard(circuit) {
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
function cleanList(value, label, maxItems, maxLength) {
    if (!Array.isArray(value))
        return { error: `${label} doit être une liste.` };
    const list = [];
    for (const item of value) {
        if (typeof item !== 'string')
            return { error: `${label} ne peut contenir que du texte.` };
        const text = item.trim();
        if (!text)
            continue; // ignore empty lines
        if (text.length > maxLength) {
            return { error: `${label} : chaque élément est limité à ${maxLength} caractères.` };
        }
        list.push(text);
    }
    if (list.length > maxItems)
        return { error: `${label} : maximum ${maxItems} éléments.` };
    return { list };
}
function cleanItinerary(value) {
    if (!Array.isArray(value))
        return { error: "L'itinéraire doit être une liste." };
    if (value.length > LIMITS.itineraryMax) {
        return { error: `L'itinéraire est limité à ${LIMITS.itineraryMax} étapes.` };
    }
    const days = [];
    for (const raw of value) {
        if (!raw || typeof raw !== 'object')
            return { error: "Une étape de l'itinéraire est invalide." };
        const { dayStart, dayEnd, title, description } = raw;
        const start = Number(dayStart);
        if (!Number.isInteger(start) || start < 1 || start > 365) {
            return { error: "Le jour de début d'une étape est invalide." };
        }
        let end = null;
        if (dayEnd !== undefined && dayEnd !== null && dayEnd !== '') {
            const endNumber = Number(dayEnd);
            if (!Number.isInteger(endNumber) || endNumber < start || endNumber > 365) {
                return { error: "Le jour de fin d'une étape est invalide." };
            }
            if (endNumber > start)
                end = endNumber; // same day as the start = a single day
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
// Reads and checks the request body. Only the fields below are ever taken from it,
// so nothing else (like _id or createdAt) can be written by the client.
function parseCircuitInput(body, requireTitle) {
    const input = body ?? {};
    const data = {};
    // Plain text fields
    const textFields = [
        ['title', 'Le titre', LIMITS.title],
        ['summary', 'Le résumé', LIMITS.summary],
        ['description', 'La description', LIMITS.description],
        ['location', 'Le lieu', LIMITS.location],
    ];
    for (const [key, label, max] of textFields) {
        if (input[key] === undefined)
            continue;
        if (typeof input[key] !== 'string')
            return { error: `${label} doit être un texte.` };
        const value = input[key].trim();
        if (value.length > max)
            return { error: `${label} ne doit pas dépasser ${max} caractères.` };
        data[key] = value;
    }
    if ((requireTitle && !data.title) || data.title === '') {
        return { error: 'Le titre est obligatoire.' };
    }
    // Optional custom slug (otherwise generated from the title when creating)
    if (input.slug !== undefined && input.slug !== '') {
        const slug = typeof input.slug === 'string' ? slugify(input.slug) : '';
        if (!slug)
            return { error: "L'adresse (slug) est invalide." };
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
        if (!Number.isInteger(order))
            return { error: "L'ordre d'affichage doit être un nombre entier." };
        data.sortOrder = order;
    }
    // Booleans
    for (const key of ['isFeatured', 'isPublished']) {
        if (input[key] === undefined)
            continue;
        if (typeof input[key] !== 'boolean')
            return { error: `${key} doit être vrai ou faux.` };
        data[key] = input[key];
    }
    // Lists of text
    const lists = [
        ['stops', 'Les étapes du trajet', LIMITS.stopsMax, LIMITS.stopLength],
        ['highlights', 'Les points forts', LIMITS.highlightsMax, LIMITS.highlightLength],
        ['included', 'La liste « inclus »', LIMITS.includedMax, LIMITS.includedLength],
        ['notIncluded', 'La liste « non inclus »', LIMITS.includedMax, LIMITS.includedLength],
    ];
    for (const [key, label, maxItems, maxLength] of lists) {
        if (input[key] === undefined)
            continue;
        const result = cleanList(input[key], label, maxItems, maxLength);
        if ('error' in result)
            return { error: result.error };
        data[key] = result.list;
    }
    // Day-by-day program
    if (input.itinerary !== undefined) {
        const result = cleanItinerary(input.itinerary);
        if ('error' in result)
            return { error: result.error };
        data.itinerary = result.itinerary;
    }
    // Themes
    if (input.tags !== undefined) {
        if (!Array.isArray(input.tags))
            return { error: 'Les thèmes doivent être une liste.' };
        const tags = [...new Set(input.tags)];
        if (!tags.every((tag) => Circuit_js_1.CIRCUIT_TAGS.includes(tag))) {
            return { error: 'Un thème est invalide.' };
        }
        data.tags = tags;
    }
    // Images (existence is checked separately, see validateMediaRefs)
    if (input.coverImage !== undefined) {
        if (input.coverImage === null || input.coverImage === '') {
            data.coverImage = null;
        }
        else if (typeof input.coverImage === 'string' && (0, mongoose_1.isValidObjectId)(input.coverImage)) {
            data.coverImage = input.coverImage;
        }
        else {
            return { error: "L'image de couverture est invalide." };
        }
    }
    if (input.gallery !== undefined) {
        if (!Array.isArray(input.gallery))
            return { error: 'La galerie doit être une liste.' };
        const ids = [...new Set(input.gallery)];
        if (ids.length > LIMITS.galleryMax) {
            return { error: `La galerie est limitée à ${LIMITS.galleryMax} médias.` };
        }
        if (!ids.every((id) => typeof id === 'string' && (0, mongoose_1.isValidObjectId)(id))) {
            return { error: 'La galerie contient un média invalide.' };
        }
        data.gallery = ids;
    }
    return { data };
}
// Checks that the chosen cover and gallery really exist and belong to the "circuit" category
async function validateMediaRefs(data) {
    if (data.coverImage) {
        const cover = await Media_js_1.Media.exists({ _id: data.coverImage, category: 'circuit', type: 'image' });
        if (!cover)
            return "L'image de couverture doit être une image de la catégorie Circuit.";
    }
    if (data.gallery && data.gallery.length > 0) {
        const found = await Media_js_1.Media.countDocuments({ _id: { $in: data.gallery }, category: 'circuit' });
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
const getPublishedCircuits = async (req, res) => {
    try {
        const page = readPositiveInt(req.query.page, 1, 1, 100000);
        const limit = readPositiveInt(req.query.limit, 9, 1, 24);
        // Only plain strings are accepted from the query string (no NoSQL operators)
        const filter = { isPublished: true };
        const { tag, featured, exclude } = req.query;
        if (typeof tag === 'string' && tag) {
            if (!Circuit_js_1.CIRCUIT_TAGS.includes(tag)) {
                return res.status(400).json({ error: 'Thème invalide.' });
            }
            filter.tags = tag;
        }
        if (featured === 'true')
            filter.isFeatured = true;
        if (typeof exclude === 'string' && exclude)
            filter.slug = { $ne: exclude.toLowerCase() };
        const [circuits, total] = await Promise.all([
            Circuit_js_1.Circuit.find(filter)
                .sort({ sortOrder: 1, createdAt: -1, _id: 1 }) // _id keeps the order stable between pages
                .skip((page - 1) * limit)
                .limit(limit)
                .populate('coverImage', 'url type altText')
                .lean(),
            Circuit_js_1.Circuit.countDocuments(filter),
        ]);
        return res.status(200).json({
            circuits: circuits.map(toCard),
            page,
            pageSize: limit,
            total,
            hasMore: page * limit < total,
        });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.getPublishedCircuits = getPublishedCircuits;
// One published circuit, with all its details
const getCircuitBySlug = async (req, res) => {
    try {
        const slug = String(req.params.slug ?? '').toLowerCase();
        const circuit = await Circuit_js_1.Circuit.findOne({ slug, isPublished: true })
            .populate('coverImage', 'url type altText')
            .lean();
        if (!circuit) {
            return res.status(404).json({ error: 'Circuit introuvable.' });
        }
        // Gallery photos, kept in the order chosen in the dashboard
        const galleryIds = (circuit.gallery ?? []).map((id) => String(id));
        const galleryMedia = galleryIds.length > 0
            ? await Media_js_1.Media.find({ _id: { $in: galleryIds } }).select('url type altText').lean()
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
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.getCircuitBySlug = getCircuitBySlug;
/* ------------------------------------------------------------------ */
/* ADMIN CONTROLLERS                                                   */
/* ------------------------------------------------------------------ */
// All circuits, drafts included, with the fields the dashboard list needs
const adminGetAllCircuits = async (_req, res) => {
    try {
        const circuits = await Circuit_js_1.Circuit.find({})
            .select('title slug location durationDays tags isPublished isFeatured sortOrder coverImage updatedAt')
            .sort({ createdAt: -1 })
            .populate('coverImage', 'url type altText')
            .lean();
        return res.status(200).json(circuits.map((circuit) => ({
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
        })));
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.adminGetAllCircuits = adminGetAllCircuits;
// One circuit with every field, for the dashboard editor (images as plain ids)
const adminGetCircuit = async (req, res) => {
    try {
        const id = String(req.params.id);
        if (!(0, mongoose_1.isValidObjectId)(id)) {
            return res.status(400).json({ error: 'Invalid id' });
        }
        const circuit = await Circuit_js_1.Circuit.findById(id).lean();
        if (!circuit) {
            return res.status(404).json({ error: 'Circuit introuvable.' });
        }
        return res.status(200).json(circuit);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.adminGetCircuit = adminGetCircuit;
const createCircuit = async (req, res) => {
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
            if (await Circuit_js_1.Circuit.exists({ slug: data.slug })) {
                return res.status(409).json({ error: 'Cette adresse (slug) est déjà utilisée.' });
            }
        }
        else {
            const base = slugify(data.title);
            if (!base) {
                return res.status(400).json({ error: 'Le titre doit contenir au moins une lettre ou un chiffre.' });
            }
            data.slug = await buildUniqueSlug(base);
        }
        const circuit = new Circuit_js_1.Circuit(data);
        if (circuit.isPublished) {
            const missing = missingForPublish(circuit);
            if (missing.length > 0) {
                return res.status(400).json({ error: `Pour publier ce circuit, complétez : ${missing.join(', ')}.` });
            }
        }
        await circuit.save();
        return res.status(201).json({ message: 'Circuit created successfully', circuit });
    }
    catch (err) {
        if (isDuplicateKeyError(err)) {
            return res.status(409).json({ error: 'Cette adresse (slug) est déjà utilisée.' });
        }
        return res.status(500).json({ error: err.message });
    }
};
exports.createCircuit = createCircuit;
// Only the fields present in the request are changed. Lists are replaced as a whole.
// The slug stays the same when the title changes, so existing links keep working;
// it only changes if a new slug is sent explicitly.
const updateCircuit = async (req, res) => {
    try {
        const id = String(req.params.id);
        if (!(0, mongoose_1.isValidObjectId)(id)) {
            return res.status(400).json({ error: 'Invalid id' });
        }
        const circuit = await Circuit_js_1.Circuit.findById(id);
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
            if (await Circuit_js_1.Circuit.exists({ slug: data.slug, _id: { $ne: id } })) {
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
    }
    catch (err) {
        if (isDuplicateKeyError(err)) {
            return res.status(409).json({ error: 'Cette adresse (slug) est déjà utilisée.' });
        }
        return res.status(500).json({ error: err.message });
    }
};
exports.updateCircuit = updateCircuit;
// Deletes the circuit only. Its images stay in Médias and can be reused.
const deleteCircuit = async (req, res) => {
    try {
        const id = String(req.params.id);
        if (!(0, mongoose_1.isValidObjectId)(id)) {
            return res.status(400).json({ error: 'Invalid id' });
        }
        const deleted = await Circuit_js_1.Circuit.findByIdAndDelete(id);
        if (!deleted) {
            return res.status(404).json({ error: 'Circuit introuvable.' });
        }
        return res.status(200).json({ message: 'Circuit deleted successfully' });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.deleteCircuit = deleteCircuit;
//# sourceMappingURL=circuitController.js.map