import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import type { UploadApiResponse } from 'cloudinary';
import { Media } from '../models/Media.js';
import { Circuit } from '../models/Circuit.js';
import cloudinary from '../config/cloudinary.js';

const CATEGORIES = ['hero', 'gallery', 'circuit'];

// Streams an in-memory file buffer to Cloudinary
function uploadToCloudinary(
  buffer: Buffer,
  options: { folder: string; resource_type: 'image' | 'video' }
): Promise<UploadApiResponse> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error || !result) return reject(error ?? new Error('Cloudinary upload failed'));
      resolve(result);
    });
    stream.end(buffer);
  });
}

// --- PUBLIC CONTROLLERS ---

// Get all media (optionally filter by category or circuitId)
export const getPublicMedia = async (req: Request, res: Response) => {
  try {
    const { category, circuitId, album } = req.query;
    const filter: any = {};

    // Only accept plain strings from the query string. Objects such as
    // ?album[$ne]= would otherwise be passed to MongoDB as operators (NoSQL injection).
    if (typeof category === 'string' && category) {
      if (!CATEGORIES.includes(category)) {
        return res.status(400).json({ error: `category must be one of: ${CATEGORIES.join(', ')}` });
      }
      filter.category = category;
    }
    if (typeof circuitId === 'string' && circuitId) {
      if (!isValidObjectId(circuitId)) {
        return res.status(400).json({ error: 'Invalid circuitId' });
      }
      filter.circuitId = circuitId;
    }
    if (typeof album === 'string' && album) filter.album = album;

    const mediaItems = await Media.find(filter).sort({ sortOrder: 1, createdAt: -1 });
    return res.status(200).json(mediaItems);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
};

// List gallery albums with their photo count and a cover (first photo by display order).
// Response: [{ name, count, coverUrl, coverType }]
export const getAlbums = async (_req: Request, res: Response) => {
  try {
    const groups = await Media.aggregate([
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
        name: g._id as string,
        count: g.count as number,
        coverUrl: g.coverUrl as string,
        coverType: g.coverType as 'image' | 'video',
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'));

    return res.status(200).json(albums);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
};

// --- ADMIN CONTROLLERS ---

// Upload a file to Cloudinary, then save the Media record.
// Request: multipart/form-data with
//   file (required), category (required), altText (the title), sortOrder, circuitId
export const createMedia = async (req: Request, res: Response) => {
  let uploaded: UploadApiResponse | null = null;

  try {
    const { circuitId, category, altText, sortOrder, album } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: 'A file is required (form field "file")' });
    }
    if (!category || !CATEGORIES.includes(category)) {
      return res.status(400).json({ error: `category must be one of: ${CATEGORIES.join(', ')}` });
    }

    const type: 'image' | 'video' = file.mimetype.startsWith('video/') ? 'video' : 'image';

    // 1. Upload to Cloudinary
    uploaded = await uploadToCloudinary(file.buffer, {
      folder: `malaso/${category}`,
      resource_type: type,
    });

    // 2. Save the record in MongoDB
    const savedMedia = await new Media({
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
  } catch (err: any) {
    // Don't leave an orphaned file in Cloudinary if the DB save failed
    if (uploaded) {
      await cloudinary.uploader
        .destroy(uploaded.public_id, { resource_type: uploaded.resource_type })
        .catch(() => undefined);
    }
    return res.status(500).json({ error: err.message });
  }
};

// Edit a media record's title (altText), sort order or category (the file itself is not replaced)
export const updateMedia = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const { altText, sortOrder, category, album } = req.body;
    const updates: any = {};

    if (altText !== undefined) updates.altText = altText;
    if (sortOrder !== undefined) updates.sortOrder = Number(sortOrder) || 0;
    if (category !== undefined) {
      if (!CATEGORIES.includes(category)) {
        return res.status(400).json({ error: `category must be one of: ${CATEGORIES.join(', ')}` });
      }
      updates.category = category;
    }

    // Albums only apply to gallery items
    if (album !== undefined) updates.album = String(album).trim();
    if (category !== undefined && category !== 'gallery') updates.album = '';

    const media = await Media.findByIdAndUpdate(id, updates, { new: true });
    if (!media) return res.status(404).json({ error: 'Media not found' });

    return res.status(200).json({ message: 'Media updated successfully', media });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
};

// Delete media from DB and Cloudinary
export const deleteMedia = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const mediaItem = await Media.findById(id);

    if (!mediaItem) {
      return res.status(404).json({ error: 'Media not found' });
    }

    // Circuits that use this image as their cover
    const usedBy = await Circuit.find({ coverImage: id }).select('title');
    const deleteLinkedCircuits = req.query.deleteCircuit === 'true';

    if (usedBy.length > 0 && !deleteLinkedCircuits) {
      const names = usedBy.map((c) => `"${c.title}"`).join(', ');
      return res.status(409).json({
        code: 'IN_USE',
        error: `Cette image est utilisée par le circuit ${names}. Cochez « Supprimer aussi le circuit lié » pour supprimer les deux.`,
      });
    }

    // Delete asset from Cloudinary (videos need their resource_type)
    await cloudinary.uploader.destroy(mediaItem.publicId, { resource_type: mediaItem.type });

    // Delete record from MongoDB
    await Media.findByIdAndDelete(id);

    // Optionally delete the circuit(s) that were using this image
    if (usedBy.length > 0) {
      await Circuit.deleteMany({ coverImage: id });
    }

    return res.status(200).json({
      message: usedBy.length > 0 ? 'Media and linked circuit deleted successfully' : 'Media deleted successfully',
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
};

// Delete a whole gallery album: every photo in it is removed from Cloudinary and from the database.
// Admin only. The body must repeat the album name ({ confirmName }) as a server-side confirmation.
export const deleteAlbum = async (req: Request, res: Response) => {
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
    const photos = await Media.find({ category: 'gallery', album: name });
    if (photos.length === 0) {
      return res.status(404).json({ error: 'Album introuvable.' });
    }

    const deletedIds: any[] = [];
    let failed = 0;
    const BATCH_SIZE = 5; // limit parallel Cloudinary calls

    for (let i = 0; i < photos.length; i += BATCH_SIZE) {
      const batch = photos.slice(i, i + BATCH_SIZE);

      const results = await Promise.allSettled(
        batch.map((photo) =>
          cloudinary.uploader.destroy(photo.publicId, {
            resource_type: photo.type,
            invalidate: true,
          })
        )
      );

      results.forEach((result, index) => {
        const photo = batch[index]!;
        // 'ok' = deleted, 'not found' = already gone from Cloudinary: both are safe to remove from the database
        if (
          result.status === 'fulfilled' &&
          (result.value.result === 'ok' || result.value.result === 'not found')
        ) {
          deletedIds.push(photo._id);
        } else {
          failed += 1;
        }
      });
    }

    // Only remove records whose file is really gone, so nothing is left orphaned in Cloudinary
    if (deletedIds.length > 0) {
      await Media.deleteMany({ _id: { $in: deletedIds }, category: 'gallery' });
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
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
};