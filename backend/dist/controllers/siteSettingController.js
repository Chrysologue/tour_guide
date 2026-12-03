"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.upsertSetting = exports.getSettingByKey = void 0;
const SiteSetting_js_1 = require("../models/SiteSetting.js");
// Get a setting by key (Public)
const getSettingByKey = async (req, res) => {
    try {
        const key = req.params.key;
        const setting = await SiteSetting_js_1.SiteSetting.findOne({ key });
        if (!setting) {
            return res.status(404).json({ error: 'Setting not found' });
        }
        return res.status(200).json(setting);
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.getSettingByKey = getSettingByKey;
// Create or update a setting (Admin only)
const upsertSetting = async (req, res) => {
    try {
        const { key, value } = req.body;
        if (!key || value === undefined) {
            return res.status(400).json({ error: 'Key and value are required' });
        }
        const updatedSetting = await SiteSetting_js_1.SiteSetting.findOneAndUpdate({ key }, { value }, { new: true, upsert: true, runValidators: true });
        return res.status(200).json({ message: 'Setting saved successfully', setting: updatedSetting });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.upsertSetting = upsertSetting;
//# sourceMappingURL=siteSettingController.js.map