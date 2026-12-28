require("dotenv").config();

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const Database = require("better-sqlite3");
const express = require("express");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const { requestSchema, statusSchema } = require("./request-schema");

const app = express();
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "0.0.0.0";
const adminToken = process.env.ADMIN_API_TOKEN || "";

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid TCP port.");
}
if (adminToken.length < 32) {
  throw new Error("Set ADMIN_API_TOKEN to a private random value of at least 32 characters.");
}

const databasePath = path.resolve(process.env.DATABASE_PATH || "./data/az-exchange.sqlite");
fs.mkdirSync(path.dirname(databasePath), { recursive: true });

const db = new Database(databasePath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.exec(`
  CREATE TABLE IF NOT EXISTS requests (
    id TEXT PRIMARY KEY,
    request_type TEXT NOT NULL,
    currency TEXT NOT NULL,
    amount REAL NOT NULL,
    contact_method TEXT NOT NULL,
    contact TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'در انتظار بررسی',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_requests_created_at ON requests(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_requests_status ON requests(status);
`);

app.disable("x-powered-by");
app.use(helmet());
app.use(express.json({ limit: "10kb", strict: true }));

const submitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "تعداد درخواست‌ها زیاد است. کمی بعد دوباره تلاش کنید." }
});

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "تعداد تلاش‌های پنل مدیریت زیاد است." }
});

function requireAdmin(req, res, next) {
  const supplied = req.get("x-admin-token") || "";
  const suppliedBuffer = Buffer.from(supplied);
  const expectedBuffer = Buffer.from(adminToken);
  const valid = suppliedBuffer.length === expectedBuffer.length &&
    crypto.timingSafeEqual(suppliedBuffer, expectedBuffer);
  if (!valid) return res.status(401).json({ error: "دسترسی مدیر تأیید نشد." });
  next();
}

app.get("/api/health", (_req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ ok: true, service: "az-exchange-request-api" });
});

app.post("/api/requests", submitLimiter, (req, res) => {
  const parsed = requestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "اطلاعات ارسالی معتبر نیست.",
      fields: parsed.error.issues.map(issue => issue.path.join("."))
    });
  }

  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const item = parsed.data;

  db.prepare(`
    INSERT INTO requests
      (id, request_type, currency, amount, contact_method, contact, note, status, created_at, updated_at)
    VALUES
      (@id, @requestType, @currency, @amount, @contactMethod, @contact, @note, @status, @createdAt, @updatedAt)
  `).run({
    id,
    requestType: item.requestType,
    currency: item.currency,
    amount: item.amount,
    contactMethod: item.contactMethod,
    contact: item.contact,
    note: item.note,
    status: "در انتظار بررسی",
    createdAt: now,
    updatedAt: now
  });

  res.status(201).json({
    ok: true,
    request: { id, status: "در انتظار بررسی", createdAt: now }
  });
});

app.use("/api/admin", adminLimiter);

app.get("/api/admin/requests", requireAdmin, (req, res) => {
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 50, 1), 100);
  const rows = db.prepare(`
    SELECT id, request_type AS requestType, currency, amount,
           contact_method AS contactMethod, contact, note, status,
           created_at AS createdAt, updated_at AS updatedAt
    FROM requests
    ORDER BY created_at DESC
    LIMIT ?
  `).all(limit);
  res.set("Cache-Control", "no-store");
  res.json({ requests: rows });
});

app.patch("/api/admin/requests/:id", requireAdmin, (req, res) => {
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "وضعیت انتخاب‌شده معتبر نیست." });

  const result = db.prepare(`
    UPDATE requests SET status = ?, updated_at = ? WHERE id = ?
  `).run(parsed.data.status, new Date().toISOString(), req.params.id);

  if (result.changes === 0) return res.status(404).json({ error: "درخواست پیدا نشد." });
  res.json({ ok: true });
});

app.get("/", (_req, res) => res.sendFile(path.join(__dirname, "index.html")));
app.get("/app.js", (_req, res) => res.sendFile(path.join(__dirname, "app.js")));
app.get("/styles.css", (_req, res) => res.sendFile(path.join(__dirname, "styles.css")));
app.get("/admin", (_req, res) => res.sendFile(path.join(__dirname, "admin.html")));
app.get("/admin.js", (_req, res) => res.sendFile(path.join(__dirname, "admin.js")));
app.get("/admin.css", (_req, res) => res.sendFile(path.join(__dirname, "admin.css")));

app.use((req, res) => res.status(404).json({ error: "مسیر موردنظر پیدا نشد." }));
app.use((err, _req, res, _next) => {
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({ error: "بدنه درخواست JSON معتبر نیست." });
  }
  res.status(500).json({ error: "خطای داخلی سرور." });
});

const server = app.listen(port, host, () => {
  console.log(`AZ Exchange API listening on http://${host}:${port}`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
