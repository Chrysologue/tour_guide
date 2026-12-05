"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteCircuit = exports.updateCircuit = exports.createCircuit = exports.adminGetAllCircuits = exports.getPublicCircuitBySlug = exports.getPublicCircuits = void 0;
const Circuit_js_1 = require("../models/Circuit.js");
// --- PUBLIC CONTROLLERS ---
// Get all published circuits (for visitors)
const getPublicCircuits = async (req, res) => {
    try {
        const circuits = await Circuit_js_1.Circuit.find({ isPublished: true }).sort({ createdAt: -1 });
        return res.status(200).json(circuits);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.getPublicCircuits = getPublicCircuits;
// Get single published circuit by slug (for tour detail page)
const getPublicCircuitBySlug = async (req, res) => {
    try {
        const slug = req.params.slug;
        const circuit = await Circuit_js_1.Circuit.findOne({ slug, isPublished: true });
        if (!circuit) {
            return res.status(404).json({ error: 'Circuit not found' });
        }
        return res.status(200).json(circuit);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.getPublicCircuitBySlug = getPublicCircuitBySlug;
// --- ADMIN CONTROLLERS ---
// Get ALL circuits (admin can see drafts & published tours)
const adminGetAllCircuits = async (req, res) => {
    try {
        const circuits = await Circuit_js_1.Circuit.find({}).sort({ createdAt: -1 });
        return res.status(200).json(circuits);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.adminGetAllCircuits = adminGetAllCircuits;
// Create a new circuit
const createCircuit = async (req, res) => {
    try {
        const { title, slug, description, location, duration, coverImage, isPublished } = req.body;
        // Check if slug already exists
        const existingSlug = await Circuit_js_1.Circuit.findOne({ slug });
        if (existingSlug) {
            return res.status(400).json({ error: 'A circuit with this slug already exists' });
        }
        const newCircuit = new Circuit_js_1.Circuit({
            title,
            slug,
            description,
            location,
            duration,
            coverImage,
            isPublished
        });
        const savedCircuit = await newCircuit.save();
        return res.status(201).json({ message: 'Circuit created successfully', circuit: savedCircuit });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.createCircuit = createCircuit;
// Update an existing circuit
const updateCircuit = async (req, res) => {
    try {
        const { id } = req.params;
        const body = req.body ?? {};
        const updates = {};
        if (body.title !== undefined)
            updates.title = body.title;
        if (body.slug !== undefined)
            updates.slug = body.slug;
        if (body.description !== undefined)
            updates.description = body.description;
        if (body.location !== undefined)
            updates.location = body.location;
        if (body.duration !== undefined)
            updates.duration = body.duration;
        if (body.coverImage !== undefined)
            updates.coverImage = body.coverImage;
        if (body.isPublished !== undefined)
            updates.isPublished = body.isPublished;
        const updatedCircuit = await Circuit_js_1.Circuit.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
        if (!updatedCircuit) {
            return res.status(404).json({ error: 'Circuit not found' });
        }
        return res.status(200).json({ message: 'Circuit updated successfully', circuit: updatedCircuit });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.updateCircuit = updateCircuit;
// Delete a circuit
const deleteCircuit = async (req, res) => {
    try {
        const { id } = req.params;
        const deletedCircuit = await Circuit_js_1.Circuit.findByIdAndDelete(id);
        if (!deletedCircuit) {
            return res.status(404).json({ error: 'Circuit not found' });
        }
        return res.status(200).json({ message: 'Circuit deleted successfully' });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.deleteCircuit = deleteCircuit;
//# sourceMappingURL=circuitController.js.map