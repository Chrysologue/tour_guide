"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const db_js_1 = require("./config/db.js");
const authRoutes_js_1 = __importDefault(require("./routes/authRoutes.js"));
const circuitRoutes_js_1 = __importDefault(require("./routes/circuitRoutes.js"));
const mediaRoutes_js_1 = __importDefault(require("./routes/mediaRoutes.js"));
const reviewRoutes_js_1 = __importDefault(require("./routes/reviewRoutes.js"));
const inquiryRoutes_js_1 = __importDefault(require("./routes/inquiryRoutes.js"));
const siteSettingRoutes_js_1 = __importDefault(require("./routes/siteSettingRoutes.js"));
const albumRoutes_js_1 = __importDefault(require("./routes/albumRoutes.js"));
const cors_1 = __importDefault(require("cors"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const app = (0, express_1.default)();
app.use(express_1.default.json());
app.use((0, cookie_parser_1.default)());
app.use((0, cors_1.default)({
    origin: "http://localhost:5173",
    credentials: true
}));
app.use('/api/auth', authRoutes_js_1.default);
app.use('/api/circuits', circuitRoutes_js_1.default);
app.use("/api/medias", mediaRoutes_js_1.default);
app.use("/api/reviews", reviewRoutes_js_1.default);
app.use("/api/inquiries", inquiryRoutes_js_1.default);
app.use('/api/settings', siteSettingRoutes_js_1.default);
app.use("/api/albums", albumRoutes_js_1.default);
const port = process.env.PORT;
app.get("/", (req, res) => {
    return res.status(200).json({ message: "Welcome to Tour Guide API" });
});
app.use((req, res, next) => {
    next({ status: 404, error: "Something went wrong" });
});
app.use((err, req, res, next) => {
    const status = err.status || 500;
    const errorMessage = status === 404 ? err.error : "Internal server error";
    return res.status(status).json({ error: errorMessage });
});
(0, db_js_1.connectToDatabase)()
    .then(() => {
    app.listen(port, () => console.log("Listening on port", port));
}).catch(err => {
    console.error(err.message);
    process.exit(1);
});
//# sourceMappingURL=server.js.map