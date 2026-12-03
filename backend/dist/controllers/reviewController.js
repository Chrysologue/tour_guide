"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteReview = exports.updateReviewStatus = exports.adminGetAllReviews = exports.createReview = exports.getPublicReviews = void 0;
const Review_js_1 = require("../models/Review.js");
// --- PUBLIC CONTROLLERS ---
// Get all approved reviews (optionally filter by circuitId)
const getPublicReviews = async (req, res) => {
    try {
        const { circuitId } = req.query;
        const filter = { status: 'approved' };
        if (circuitId)
            filter.circuitId = circuitId;
        const reviews = await Review_js_1.Review.find(filter).sort({ createdAt: -1 });
        return res.status(200).json(reviews);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.getPublicReviews = getPublicReviews;
// Submit a new review (Public - defaults to 'pending' status)
const createReview = async (req, res) => {
    try {
        const { circuitId, customerName, email, rating, comment } = req.body;
        if (!customerName || !email || !rating || !comment) {
            return res.status(400).json({ error: 'Missing required review fields' });
        }
        const newReview = new Review_js_1.Review({
            circuitId: circuitId || null,
            customerName,
            email,
            rating,
            comment,
            status: 'pending' // Requires admin approval
        });
        const savedReview = await newReview.save();
        return res.status(201).json({ message: 'Review submitted successfully and is pending approval', review: savedReview });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.createReview = createReview;
// --- ADMIN CONTROLLERS ---
// Get all reviews (Admin can see pending, approved, and rejected)
const adminGetAllReviews = async (req, res) => {
    try {
        const reviews = await Review_js_1.Review.find({}).sort({ createdAt: -1 });
        return res.status(200).json(reviews);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.adminGetAllReviews = adminGetAllReviews;
// Update review status (approve, reject)
const updateReviewStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        if (!['pending', 'approved', 'rejected'].includes(status)) {
            return res.status(400).json({ error: 'Invalid status value' });
        }
        const updatedReview = await Review_js_1.Review.findByIdAndUpdate(id, { status }, { new: true, runValidators: true });
        if (!updatedReview) {
            return res.status(404).json({ error: 'Review not found' });
        }
        return res.status(200).json({ message: 'Review status updated', review: updatedReview });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.updateReviewStatus = updateReviewStatus;
// Delete a review
const deleteReview = async (req, res) => {
    try {
        const { id } = req.params;
        const deletedReview = await Review_js_1.Review.findByIdAndDelete(id);
        if (!deletedReview) {
            return res.status(404).json({ error: 'Review not found' });
        }
        return res.status(200).json({ message: 'Review deleted successfully' });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.deleteReview = deleteReview;
//# sourceMappingURL=reviewController.js.map