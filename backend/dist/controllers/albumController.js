"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteAlbum = exports.updateAlbum = exports.createAlbum = exports.getAlbumBySlug = exports.getPublicAlbums = exports.getAlbums = void 0;
const mongoose_1 = require("mongoose");
const Album_js_1 = require("../models/Album.js");
const Media_js_1 = require("../models/Media.js");
const cloudinary_js_1 = __importDefault(require("../config/cloudinary.js"));
const NAME_MAX = 80;
const DESCRIPTION_MAX = 300;
// "Île Sainte-Marie" -> "ile-sainte-marie"
function slugify(text) {
    return text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}
// Validates the request body. Only these three fields are ever read from it.
function parseAlbumInput(body, requireAll) {
    const data = {};
    if (requireAll || body?.name !== undefined) {
        const name = typeof body?.name === 'string' ? body.name.trim() : '';
        if (!name || name.length > NAME_MAX) {
            return { error: `Le nom est obligatoire (maximum ${NAME_MAX} caractères).` };
        }
        data.name = name;
    }
    if (requireAll || body?.description !== undefined) {
        const description = typeof body?.description === 'string' ? body.description.trim() : '';
        if (!description || description.length > DESCRIPTION_MAX) {
            return { error: `La description est obligatoire (maximum ${DESCRIPTION_MAX} caractères).` };
        }
        data.description = description;
    }
    if (body?.sortOrder !== undefined && body.sortOrder !== '') {
        const sortOrder = Number(body.sortOrder);
        if (!Number.isFinite(sortOrder)) {
            return { error: "L'ordre d'affichage doit être un nombre." };
        }
        data.sortOrder = Math.trunc(sortOrder);
    }
    return { data };
}
function isDuplicateKeyError(err) {
    return err?.code === 11000;
}
// --- PUBLIC CONTROLLERS ---
// List all albums with their photo count and cover (first photo by display order).
// Albums with no photo yet have count 0 and no cover: the public page can hide them.
const getAlbums = async (_req, res) => {
    try {
        const [albums, stats] = await Promise.all([
            Album_js_1.Album.find().sort({ sortOrder: 1, name: 1 }),
            Media_js_1.Media.aggregate([
                { $match: { category: 'gallery', albumId: { $ne: null } } },
                { $sort: { sortOrder: 1, createdAt: -1 } },
                {
                    $group: {
                        _id: '$albumId',
                        count: { $sum: 1 },
                        coverUrl: { $first: '$url' },
                        coverType: { $first: '$type' },
                    },
                },
            ]),
        ]);
        const statsById = new Map(stats.map((s) => [String(s._id), s]));
        return res.status(200).json(albums.map((album) => {
            const s = statsById.get(String(album._id));
            return {
                _id: album._id,
                name: album.name,
                slug: album.slug,
                description: album.description,
                sortOrder: album.sortOrder,
                count: s?.count ?? 0,
                coverUrl: s?.coverUrl ?? null,
                coverType: s?.coverType ?? null,
            };
        }));
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.getAlbums = getAlbums;
// Reads a query-string integer safely (plain strings only), clamped to [min, max]
function readPositiveInt(value, fallback, min, max) {
    const parsed = typeof value === 'string' ? Number.parseInt(value, 10) : NaN;
    if (!Number.isFinite(parsed))
        return fallback;
    return Math.min(Math.max(parsed, min), max);
}
// Paginated list of albums for the public gallery (infinite scroll).
// Only albums that contain at least one photo are returned.
// Response: { albums: [{ _id, name, slug, description, count, coverUrl, coverType }], page, pageSize, total, hasMore }
const getPublicAlbums = async (req, res) => {
    try {
        const page = readPositiveInt(req.query.page, 1, 1, 100000);
        const limit = readPositiveInt(req.query.limit, 12, 1, 48);
        const [result] = await Media_js_1.Media.aggregate([
            { $match: { category: 'gallery', albumId: { $ne: null } } },
            { $sort: { sortOrder: 1, createdAt: -1, _id: 1 } },
            {
                $group: {
                    _id: '$albumId',
                    count: { $sum: 1 },
                    coverUrl: { $first: '$url' },
                    coverType: { $first: '$type' },
                },
            },
            {
                $lookup: {
                    from: Album_js_1.Album.collection.name,
                    localField: '_id',
                    foreignField: '_id',
                    as: 'album',
                },
            },
            { $unwind: '$album' },
            { $sort: { 'album.sortOrder': 1, 'album.name': 1, 'album._id': 1 } },
            {
                $facet: {
                    items: [
                        { $skip: (page - 1) * limit },
                        { $limit: limit },
                        {
                            $project: {
                                _id: '$album._id',
                                name: '$album.name',
                                slug: '$album.slug',
                                description: '$album.description',
                                count: 1,
                                coverUrl: 1,
                                coverType: 1,
                            },
                        },
                    ],
                    total: [{ $count: 'n' }],
                },
            },
        ]);
        const total = result?.total?.[0]?.n ?? 0;
        return res.status(200).json({
            albums: result?.items ?? [],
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
exports.getPublicAlbums = getPublicAlbums;
// One album (by slug) with its photos, paginated (?page=1&limit=48)
const getAlbumBySlug = async (req, res) => {
    try {
        const slug = String(req.params.slug ?? '').toLowerCase();
        const album = await Album_js_1.Album.findOne({ slug });
        if (!album) {
            return res.status(404).json({ error: 'Album introuvable.' });
        }
        const page = readPositiveInt(req.query.page, 1, 1, 100000);
        const limit = readPositiveInt(req.query.limit, 48, 1, 100);
        const filter = { albumId: album._id, category: 'gallery' };
        const [photos, total] = await Promise.all([
            Media_js_1.Media.find(filter)
                .sort({ sortOrder: 1, createdAt: -1, _id: 1 }) // _id keeps the order stable between pages
                .skip((page - 1) * limit)
                .limit(limit),
            Media_js_1.Media.countDocuments(filter),
        ]);
        return res.status(200).json({
            album: {
                _id: album._id,
                name: album.name,
                slug: album.slug,
                description: album.description,
            },
            photos,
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
exports.getAlbumBySlug = getAlbumBySlug;
// --- ADMIN CONTROLLERS ---
const createAlbum = async (req, res) => {
    try {
        const parsed = parseAlbumInput(req.body, true);
        if ('error' in parsed) {
            return res.status(400).json({ error: parsed.error });
        }
        const { name, description, sortOrder } = parsed.data;
        const slug = slugify(name);
        if (!slug) {
            return res.status(400).json({ error: 'Le nom doit contenir au moins une lettre ou un chiffre.' });
        }
        const album = await Album_js_1.Album.create({
            name: name,
            slug,
            description: description,
            sortOrder: sortOrder ?? 0,
        });
        return res.status(201).json({ message: 'Album created successfully', album });
    }
    catch (err) {
        if (isDuplicateKeyError(err)) {
            return res.status(409).json({ error: 'Un album avec ce nom existe déjà.' });
        }
        return res.status(500).json({ error: err.message });
    }
};
exports.createAlbum = createAlbum;
const updateAlbum = async (req, res) => {
    try {
        const id = String(req.params.id);
        if (!(0, mongoose_1.isValidObjectId)(id)) {
            return res.status(400).json({ error: 'Invalid id' });
        }
        const album = await Album_js_1.Album.findById(id);
        if (!album) {
            return res.status(404).json({ error: 'Album introuvable.' });
        }
        const parsed = parseAlbumInput(req.body, false);
        if ('error' in parsed) {
            return res.status(400).json({ error: parsed.error });
        }
        const { name, description, sortOrder } = parsed.data;
        if (name !== undefined && name !== album.name) {
            const slug = slugify(name);
            if (!slug) {
                return res.status(400).json({ error: 'Le nom doit contenir au moins une lettre ou un chiffre.' });
            }
            album.name = name;
            album.slug = slug;
        }
        if (description !== undefined)
            album.description = description;
        if (sortOrder !== undefined)
            album.sortOrder = sortOrder;
        await album.save();
        return res.status(200).json({ message: 'Album updated successfully', album });
    }
    catch (err) {
        if (isDuplicateKeyError(err)) {
            return res.status(409).json({ error: 'Un album avec ce nom existe déjà.' });
        }
        return res.status(500).json({ error: err.message });
    }
};
exports.updateAlbum = updateAlbum;
// Delete an album and ALL its photos (Cloudinary + database). Irreversible.
// The body must repeat the album name ({ confirmName }) as a server-side confirmation.
const deleteAlbum = async (req, res) => {
    try {
        const id = String(req.params.id);
        if (!(0, mongoose_1.isValidObjectId)(id)) {
            return res.status(400).json({ error: 'Invalid id' });
        }
        const album = await Album_js_1.Album.findById(id);
        if (!album) {
            return res.status(404).json({ error: 'Album introuvable.' });
        }
        const confirmName = typeof req.body?.confirmName === 'string' ? req.body.confirmName.trim() : '';
        if (confirmName !== album.name) {
            return res.status(400).json({ error: "Le nom de confirmation ne correspond pas à l'album." });
        }
        const photos = await Media_js_1.Media.find({ albumId: album._id, category: 'gallery' });
        const deletedIds = [];
        let failed = 0;
        const BATCH_SIZE = 5; // limit parallel Cloudinary calls
        for (let i = 0; i < photos.length; i += BATCH_SIZE) {
            const batch = photos.slice(i, i + BATCH_SIZE);
            const results = await Promise.allSettled(batch.map((photo) => cloudinary_js_1.default.uploader.destroy(photo.publicId, {
                resource_type: photo.type,
                invalidate: true,
            })));
            results.forEach((result, index) => {
                const photo = batch[index];
                // 'ok' = deleted, 'not found' = already gone from Cloudinary: both are safe to remove from the database
                if (result.status === 'fulfilled' &&
                    (result.value.result === 'ok' || result.value.result === 'not found')) {
                    deletedIds.push(photo._id);
                }
                else {
                    failed += 1;
                }
            });
        }
        // Only remove records whose file is really gone, so nothing is left orphaned in Cloudinary
        if (deletedIds.length > 0) {
            await Media_js_1.Media.deleteMany({ _id: { $in: deletedIds }, albumId: album._id, category: 'gallery' });
        }
        if (failed > 0) {
            return res.status(502).json({
                error: `${deletedIds.length} photo(s) supprimée(s), mais ${failed} n'ont pas pu être supprimées de Cloudinary. L'album existe encore : réessayez.`,
            });
        }
        await Album_js_1.Album.findByIdAndDelete(album._id);
        return res.status(200).json({ message: 'Album deleted successfully', deleted: deletedIds.length });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.deleteAlbum = deleteAlbum;
//# sourceMappingURL=albumController.js.map