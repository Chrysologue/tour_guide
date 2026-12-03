"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteInquiry = exports.updateInquiryStatus = exports.adminGetAllInquiries = exports.createInquiry = void 0;
const Inquiry_js_1 = require("../models/Inquiry.js");
// --- PUBLIC CONTROLLERS ---
// Submit a contact/tour inquiry
const createInquiry = async (req, res) => {
    try {
        const { circuitId, name, email, phone, subject, message } = req.body;
        if (!name || !email || !subject || !message) {
            return res.status(400).json({ error: 'Missing required inquiry fields' });
        }
        const newInquiry = new Inquiry_js_1.Inquiry({
            circuitId: circuitId || null,
            name,
            email,
            phone: phone || '',
            subject,
            message,
            status: 'new'
        });
        const savedInquiry = await newInquiry.save();
        return res.status(201).json({ message: 'Inquiry submitted successfully', inquiry: savedInquiry });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.createInquiry = createInquiry;
// --- ADMIN CONTROLLERS ---
// Get all inquiries
const adminGetAllInquiries = async (req, res) => {
    try {
        const inquiries = await Inquiry_js_1.Inquiry.find({}).sort({ createdAt: -1 });
        return res.status(200).json(inquiries);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.adminGetAllInquiries = adminGetAllInquiries;
// Update inquiry status (new, read, replied, archived)
const updateInquiryStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        if (!['new', 'read', 'replied', 'archived'].includes(status)) {
            return res.status(400).json({ error: 'Invalid status value' });
        }
        const updatedInquiry = await Inquiry_js_1.Inquiry.findByIdAndUpdate(id, { status }, { new: true, runValidators: true });
        if (!updatedInquiry) {
            return res.status(404).json({ error: 'Inquiry not found' });
        }
        return res.status(200).json({ message: 'Inquiry status updated', inquiry: updatedInquiry });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.updateInquiryStatus = updateInquiryStatus;
// Delete an inquiry
const deleteInquiry = async (req, res) => {
    try {
        const { id } = req.params;
        const deletedInquiry = await Inquiry_js_1.Inquiry.findByIdAndDelete(id);
        if (!deletedInquiry) {
            return res.status(404).json({ error: 'Inquiry not found' });
        }
        return res.status(200).json({ message: 'Inquiry deleted successfully' });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.deleteInquiry = deleteInquiry;
//# sourceMappingURL=inquiryController.js.map