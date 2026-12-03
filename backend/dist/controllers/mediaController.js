"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteAlbum = exports.deleteMedia = exports.updateMedia = exports.createMedia = exports.getAlbums = exports.getPublicMedia = void 0;
const mongoose_1 = require("mongoose");
const Media_js_1 = require("../models/Media.js");
const Circuit_js_1 = require("../models/Circuit.js");
const cloudinary_js_1 = __importDefault(require("../config/cloudinary.js"));
const CATEGORIES = ['hero', 'gallery', 'circuit'];
// Streams an in-memory file buffer to Cloudinary
function uploadToCloudinary(buffer, options) {
    return new Promise((resolve, reject) => {
        const stream = cloudinary_js_1.default.uploader.upload_stream(options, (error, result) => {
            if (error || !result)
                return reject(error ?? new Error('Cloudinary upload failed'));
            resolve(result);
        });
        stream.end(buffer);
    });
}
// --- PUBLIC CONTROLLERS ---
// Get all media (optionally filter by category or circuitId)
const getPublicMedia = async (req, res) => {
    try {
        const { category, circuitId, album } = req.query;
        const filter = {};
        // Only accept plain strings from the query string. Objects such as
        // ?album[$ne]= would otherwise be passed to MongoDB as operators (NoSQL injection).
        if (typeof category === 'string' && category) {
            if (!CATEGORIES.includes(category)) {
                return res.status(400).json({ error: `category must be one of: ${CATEGORIES.join(', ')}` });
            }
            filter.category = category;
        }
        if (typeof circuitId === 'string' && circuitId) {
            if (!(0, mongoose_1.isValidObjectId)(circuitId)) {
                return res.status(400).json({ error: 'Invalid circuitId' });
            }
            filter.circuitId = circuitId;
        }
        if (typeof album === 'string' && album)
            filter.album = album;
        const mediaItems = await Media_js_1.Media.find(filter).sort({ sortOrder: 1, createdAt: -1 });
        return res.status(200).json(mediaItems);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.getPublicMedia = getPublicMedia;
// List gallery albums with their photo count and a cover (first photo by display order).
// Response: [{ name, count, coverUrl, coverType }]
const getAlbums = async (_req, res) => {
    try {
        const groups = await Media_js_1.Media.aggregate([
            { $match: { category: 'gallery', album: { $ne: '' } } },
            { $sort: { sortOrder: 1, createdAt: -1 } },
            {
                $group: {
                    _id: '$album',
                    count: { $sum: 1 },
                    coverUrl: { $first: '$url' },
                    coverType: { $first: '$type' },
                },
            },
        ]);
        const albums = groups
            .map((g) => ({
            name: g._id,
            count: g.count,
            coverUrl: g.coverUrl,
            coverType: g.coverType,
        }))
            .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
        return res.status(200).json(albums);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.getAlbums = getAlbums;
// --- ADMIN CONTROLLERS ---
// Upload a file to Cloudinary, then save the Media record.
// Request: multipart/form-data with
//   file (required), category (required), altText (the title), sortOrder, circuitId
const createMedia = async (req, res) => {
    let uploaded = null;
    try {
        const { circuitId, category, altText, sortOrder, album } = req.body;
        const file = req.file;
        if (!file) {
            return res.status(400).json({ error: 'A file is required (form field "file")' });
        }
        if (!category || !CATEGORIES.includes(category)) {
            return res.status(400).json({ error: `category must be one of: ${CATEGORIES.join(', ')}` });
        }
        const type = file.mimetype.startsWith('video/') ? 'video' : 'image';
        // 1. Upload to Cloudinary
        uploaded = await uploadToCloudinary(file.buffer, {
            folder: `malaso/${category}`,
            resource_type: type,
        });
        // 2. Save the record in MongoDB
        const savedMedia = await new Media_js_1.Media({
            circuitId: circuitId || null,
            type,
            category,
            url: uploaded.secure_url,
            publicId: uploaded.public_id,
            altText: altText || '',
            album: category === 'gallery' ? String(album ?? '').trim() : '',
            sortOrder: Number(sortOrder) || 0,
        }).save();
        return res.status(201).json({ message: 'Media added successfully', media: savedMedia });
    }
    catch (err) {
        // Don't leave an orphaned file in Cloudinary if the DB save failed
        if (uploaded) {
            await cloudinary_js_1.default.uploader
                .destroy(uploaded.public_id, { resource_type: uploaded.resource_type })
                .catch(() => undefined);
        }
        return res.status(500).json({ error: err.message });
    }
};
exports.createMedia = createMedia;
// Edit a media record's title (altText), sort order or category (the file itself is not replaced)
const updateMedia = async (req, res) => {
    try {
        const id = String(req.params.id);
        const { altText, sortOrder, category, album } = req.body;
        const updates = {};
        if (altText !== undefined)
            updates.altText = altText;
        if (sortOrder !== undefined)
            updates.sortOrder = Number(sortOrder) || 0;
        if (category !== undefined) {
            if (!CATEGORIES.includes(category)) {
                return res.status(400).json({ error: `category must be one of: ${CATEGORIES.join(', ')}` });
            }
            updates.category = category;
        }
        // Albums only apply to gallery items
        if (album !== undefined)
            updates.album = String(album).trim();
        if (category !== undefined && category !== 'gallery')
            updates.album = '';
        const media = await Media_js_1.Media.findByIdAndUpdate(id, updates, { new: true });
        if (!media)
            return res.status(404).json({ error: 'Media not found' });
        return res.status(200).json({ message: 'Media updated successfully', media });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.updateMedia = updateMedia;
// Delete media from DB and Cloudinary
const deleteMedia = async (req, res) => {
    try {
        const id = String(req.params.id);
        const mediaItem = await Media_js_1.Media.findById(id);
        if (!mediaItem) {
            return res.status(404).json({ error: 'Media not found' });
        }
        // Circuits that use this image as their cover
        const usedBy = await Circuit_js_1.Circuit.find({ coverImage: id }).select('title');
        const deleteLinkedCircuits = req.query.deleteCircuit === 'true';
        if (usedBy.length > 0 && !deleteLinkedCircuits) {
            const names = usedBy.map((c) => `"${c.title}"`).join(', ');
            return res.status(409).json({
                code: 'IN_USE',
                error: `Cette image est utilisée par le circuit ${names}. Cochez « Supprimer aussi le circuit lié » pour supprimer les deux.`,
            });
        }
        // Delete asset from Cloudinary (videos need their resource_type)
        await cloudinary_js_1.default.uploader.destroy(mediaItem.publicId, { resource_type: mediaItem.type });
        // Delete record from MongoDB
        await Media_js_1.Media.findByIdAndDelete(id);
        // Optionally delete the circuit(s) that were using this image
        if (usedBy.length > 0) {
            await Circuit_js_1.Circuit.deleteMany({ coverImage: id });
        }
        return res.status(200).json({
            message: usedBy.length > 0 ? 'Media and linked circuit deleted successfully' : 'Media deleted successfully',
        });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.deleteMedia = deleteMedia;
// Delete a whole gallery album: every photo in it is removed from Cloudinary and from the database.
// Admin only. The body must repeat the album name ({ confirmName }) as a server-side confirmation.
const deleteAlbum = async (req, res) => {
    try {
        const name = String(req.params.name ?? '').trim();
        const confirmName = String(req.body?.confirmName ?? '').trim();
        if (!name) {
            return res.status(400).json({ error: "Nom d'album manquant." });
        }
        if (confirmName !== name) {
            return res.status(400).json({ error: "Le nom de confirmation ne correspond pas à l'album." });
        }
        // Exact match on a plain string, and only gallery items can be deleted this way
        const photos = await Media_js_1.Media.find({ category: 'gallery', album: name });
        if (photos.length === 0) {
            return res.status(404).json({ error: 'Album introuvable.' });
        }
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
            await Media_js_1.Media.deleteMany({ _id: { $in: deletedIds }, category: 'gallery' });
        }
        if (failed > 0) {
            return res.status(502).json({
                error: `${deletedIds.length} photo(s) supprimée(s), mais ${failed} n'ont pas pu être supprimées de Cloudinary. L'album existe encore : réessayez.`,
            });
        }
        return res.status(200).json({
            message: 'Album deleted successfully',
            deleted: deletedIds.length,
        });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.deleteAlbum = deleteAlbum;
//# sourceMappingURL=mediaController.js.map