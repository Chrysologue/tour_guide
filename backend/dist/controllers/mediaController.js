"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteMedia = exports.updateMedia = exports.createMedia = exports.getPublicMedia = void 0;
const mongoose_1 = require("mongoose");
const Media_js_1 = require("../models/Media.js");
const Circuit_js_1 = require("../models/Circuit.js");
const Album_js_1 = require("../models/Album.js");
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
// Returns true when the value is a valid id of an existing album
async function albumExists(value) {
    if (typeof value !== 'string' || !value || !(0, mongoose_1.isValidObjectId)(value))
        return false;
    return (await Album_js_1.Album.exists({ _id: value })) !== null;
}
// --- PUBLIC CONTROLLERS ---
// Get all media (optionally filter by category, circuitId or albumId)
const getPublicMedia = async (req, res) => {
    try {
        const { category, circuitId, albumId } = req.query;
        const filter = {};
        // Only accept plain strings from the query string. Objects such as
        // ?albumId[$ne]= would otherwise be passed to MongoDB as operators (NoSQL injection).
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
        if (typeof albumId === 'string' && albumId) {
            if (!(0, mongoose_1.isValidObjectId)(albumId)) {
                return res.status(400).json({ error: 'Invalid albumId' });
            }
            filter.albumId = albumId;
        }
        const mediaItems = await Media_js_1.Media.find(filter).sort({ sortOrder: 1, createdAt: -1 });
        return res.status(200).json(mediaItems);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.getPublicMedia = getPublicMedia;
// --- ADMIN CONTROLLERS ---
// Upload a file to Cloudinary, then save the Media record.
// Request: multipart/form-data with
//   file (required), category (required), altText, sortOrder, circuitId,
//   albumId (required when category is "gallery")
const createMedia = async (req, res) => {
    let uploaded = null;
    try {
        const { circuitId, category, altText, sortOrder, albumId } = req.body;
        const file = req.file;
        if (!file) {
            return res.status(400).json({ error: 'A file is required (form field "file")' });
        }
        if (!category || !CATEGORIES.includes(category)) {
            return res.status(400).json({ error: `category must be one of: ${CATEGORIES.join(', ')}` });
        }
        // Gallery photos must belong to an existing album. Checked before uploading anything.
        if (category === 'gallery' && !(await albumExists(albumId))) {
            return res.status(400).json({ error: 'Choisissez un album existant pour une photo de la galerie.' });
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
            albumId: category === 'gallery' ? albumId : null,
            type,
            category,
            url: uploaded.secure_url,
            publicId: uploaded.public_id,
            altText: altText || '',
            sortOrder: Number(sortOrder) || 0,
        }).save();
        return res.status(201).json({ message: 'Media added successfully', media: savedMedia });
    }
    catch (err) {
        console.error('Media error:', err);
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
// Edit a media record's title (altText), sort order, category or album (the file itself is not replaced)
const updateMedia = async (req, res) => {
    try {
        const id = String(req.params.id);
        if (!(0, mongoose_1.isValidObjectId)(id)) {
            return res.status(400).json({ error: 'Invalid id' });
        }
        const { altText, sortOrder, category, albumId } = req.body;
        const existing = await Media_js_1.Media.findById(id);
        if (!existing)
            return res.status(404).json({ error: 'Media not found' });
        const updates = {};
        if (altText !== undefined)
            updates.altText = String(altText);
        if (sortOrder !== undefined)
            updates.sortOrder = Number(sortOrder) || 0;
        let nextCategory = existing.category;
        if (category !== undefined) {
            if (!CATEGORIES.includes(category)) {
                return res.status(400).json({ error: `category must be one of: ${CATEGORIES.join(', ')}` });
            }
            nextCategory = category;
            updates.category = category;
        }
        // An image used by a circuit (cover or gallery) can't be moved to another category
        if (existing.category === 'circuit' && nextCategory !== 'circuit') {
            if (await Circuit_js_1.Circuit.exists({ $or: [{ coverImage: id }, { gallery: id }] })) {
                return res.status(409).json({ error: "Ce média est utilisé par un circuit (couverture ou galerie)." });
            }
        }
        // Albums only apply to gallery photos, and a gallery photo always needs one
        if (nextCategory === 'gallery') {
            const nextAlbumId = albumId !== undefined ? albumId : existing.albumId ? String(existing.albumId) : '';
            if (!(await albumExists(nextAlbumId))) {
                return res.status(400).json({ error: 'Choisissez un album existant pour une photo de la galerie.' });
            }
            updates.albumId = nextAlbumId;
        }
        else {
            updates.albumId = null;
        }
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
        if (!(0, mongoose_1.isValidObjectId)(id)) {
            return res.status(400).json({ error: 'Invalid id' });
        }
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
        // Remove it from the galleries of the circuits that listed it (those circuits are kept)
        await Circuit_js_1.Circuit.updateMany({ gallery: id }, { $pull: { gallery: new mongoose_1.Types.ObjectId(id) } });
        return res.status(200).json({
            message: usedBy.length > 0 ? 'Media and linked circuit deleted successfully' : 'Media deleted successfully',
        });
    }
    catch (err) {
        console.error('Media error:', err);
        return res.status(500).json({ error: err.message });
    }
};
exports.deleteMedia = deleteMedia;
//# sourceMappingURL=mediaController.js.map