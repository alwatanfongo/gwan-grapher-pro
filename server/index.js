import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { fileURLToPath } from "url";
import express from "express";
import Busboy from "busboy";
import { configured, query, watchDatabase } from "./db.js";
import {
  cookieSecure,
  dummyPasswordHash,
  hashToken,
  newToken,
  readCookie,
  sameOrigin,
  serializeCookie,
  tokensMatch,
  verifyPassword
} from "./auth.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const uploadDir = path.resolve(process.env.UPLOAD_DIR || path.join(root, "data", "uploads"));
const MAX_BYTES = 50 * 1024 * 1024;
const CATEGORIES = new Set(["wedding", "birthday", "films", "mascot", "studio", "social"]);
const SUBCATEGORIES = new Set(["moments", "portrait", "ceremony"]);
const TYPES = {
  jpg: { kind: "photo", mime: "image/jpeg" },
  png: { kind: "photo", mime: "image/png" },
  webp: { kind: "photo", mime: "image/webp" },
  gif: { kind: "photo", mime: "image/gif" },
  mp4: { kind: "video", mime: "video/mp4" },
  webm: { kind: "video", mime: "video/webm" }
};
const PATH_RE = /^[a-z]+\/[0-9a-f-]{36}\.[a-z0-9]+$/;
const LOCK_AFTER = 8;
const LOCK_MS = 15 * 60 * 1000;
const SESSION_SECONDS = 60 * 60 * 12;

fs.mkdirSync(path.join(uploadDir, ".tmp"), { recursive: true });

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));
app.use((req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.set("X-Frame-Options", "SAMEORIGIN");
  if (!readCookie(req, "gwan_csrf")) {
    res.append("Set-Cookie", serializeCookie("gwan_csrf", newToken(), {
      maxAge: SESSION_SECONDS,
      httpOnly: false,
      secure: cookieSecure(req)
    }));
  }
  next();
});

function sendError(res, status, message) {
  res.status(status).json({ error: message });
}

function requireReady(req, res, next) {
  if (!configured()) return sendError(res, 503, "The database is not connected yet. Nothing was saved.");
  next();
}

async function sessionFrom(req) {
  if (!configured()) return null;
  const token = readCookie(req, "gwan_session");
  if (!token) return null;
  const found = await query(
    "select token_hash, csrf_token, expires_at from sessions where token_hash = $1",
    [hashToken(token)]
  );
  const row = found.rows[0];
  if (!row || new Date(row.expires_at).getTime() <= Date.now()) {
    if (row) await query("delete from sessions where token_hash = $1", [row.token_hash]);
    return null;
  }
  return { token, csrfToken: row.csrf_token };
}

async function requireOwner(req, res, next) {
  try {
    const session = await sessionFrom(req);
    if (!session) return sendError(res, 401, "Sign in as the owner first.");
    req.ownerSession = session;
    next();
  } catch (error) {
    sendError(res, 500, "The owner session could not be checked.");
  }
}

function requireCsrf(req, res, next) {
  if (!sameOrigin(req)) return sendError(res, 403, "This request was rejected.");
  const header = req.get("x-csrf-token") || "";
  const cookie = readCookie(req, "gwan_csrf");
  if (!tokensMatch(header, cookie)) return sendError(res, 403, "The form token did not match. Reload the page and try again.");
  next();
}

function clientIp(req) {
  return req.ip || req.socket.remoteAddress || "unknown";
}

function detectType(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "jpg";
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return "png";
  if (buffer.length >= 6 && buffer.toString("ascii", 0, 6) === "GIF87a") return "gif";
  if (buffer.length >= 6 && buffer.toString("ascii", 0, 6) === "GIF89a") return "gif";
  if (buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") return "webp";
  if (buffer.length >= 12 && buffer.toString("ascii", 4, 8) === "ftyp") return "mp4";
  if (buffer.length >= 4 && buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3) return "webm";
  return "";
}

function insideUpload(target) {
  const resolved = path.resolve(target);
  const base = uploadDir.endsWith(path.sep) ? uploadDir : uploadDir + path.sep;
  return resolved.startsWith(base);
}

function mediaUrl(storagePath) {
  return "/uploads/" + storagePath;
}

function present(row) {
  return {
    id: row.id,
    kind: row.kind,
    category: row.category,
    title: row.title,
    description: row.description,
    storagePath: row.storage_path,
    url: mediaUrl(row.storage_path),
    published: row.published,
    sortOrder: row.sort_order,
    subcategory: row.subcategory || null
  };
}

function cleanText(value, max) {
  return String(value || "").trim().slice(0, max);
}

function subcategoryFor(category, value, required) {
  if (category !== "wedding") return null;
  const sub = cleanText(value, 20);
  if (!SUBCATEGORIES.has(sub)) {
    if (!required && !sub) return null;
    throw Object.assign(new Error("Choose Wedding Moments, Bridal Portrait or Wedding Ceremony. Nothing was saved."), { status: 400 });
  }
  return sub;
}

function safeAsset(value) {
  if (typeof value !== "string") return "";
  if (/^(images|videos)\/[A-Za-z0-9._-]+$/.test(value)) return value;
  if (/^\/uploads\/[a-z]+\/[0-9a-f-]{36}\.[a-z0-9]+$/.test(value)) return value;
  return "";
}

function cleanSite(body) {
  const contact = body && body.contact ? body.contact : {};
  const email = cleanText(contact.email, 120);
  const phoneDisplay = cleanText(contact.phoneDisplay, 40);
  const phoneTel = cleanText(contact.phoneTel, 40).replace(/[^\d+]/g, "");
  const whatsapp = cleanText(contact.whatsapp, 20).replace(/\D/g, "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw Object.assign(new Error("Enter a valid email address. Nothing was saved."), { status: 400 });
  }
  if (!phoneDisplay || !phoneTel || !whatsapp) {
    throw Object.assign(new Error("Phone and WhatsApp are required. Nothing was saved."), { status: 400 });
  }
  const servicesIn = body && body.services ? body.services : {};
  const tags = (value) => (Array.isArray(value) ? value : String(value || "").split(","))
    .map((item) => cleanText(item, 60))
    .filter(Boolean)
    .slice(0, 16);
  const services = {
    intro: cleanText(servicesIn.intro, 800),
    mascotBody: cleanText(servicesIn.mascotBody, 800),
    studioBody: cleanText(servicesIn.studioBody, 800),
    studioKicker: cleanText(servicesIn.studioKicker, 200),
    mascotTags: tags(servicesIn.mascotTags),
    studioTags: tags(servicesIn.studioTags)
  };
  const social = (Array.isArray(body.social) ? body.social : []).slice(0, 3).map((profile) => {
    let url = "";
    try {
      const parsed = new URL(String(profile.url || ""));
      if (parsed.protocol !== "https:") throw new Error("bad");
      url = parsed.toString();
    } catch (error) {
      throw Object.assign(new Error("Each profile link must start with https://. Nothing was saved."), { status: 400 });
    }
    return {
      id: cleanText(profile.id, 40),
      name: cleanText(profile.name, 80),
      username: cleanText(profile.username, 80),
      url,
      description: cleanText(profile.description, 400),
      profileImage: safeAsset(profile.profileImage),
      previews: (Array.isArray(profile.previews) ? profile.previews : []).map(safeAsset).filter(Boolean).slice(0, 3)
    };
  });
  return { contact: { phoneDisplay, phoneTel, email, whatsapp }, services, social };
}

function readUpload(req) {
  return new Promise((resolve, reject) => {
    let busboy;
    try {
      busboy = Busboy({
        headers: req.headers,
        limits: { files: 1, fileSize: MAX_BYTES, fields: 12, fieldSize: 4000 }
      });
    } catch (error) {
      reject(Object.assign(new Error("The upload could not be read."), { status: 400 }));
      return;
    }
    const fields = {};
    const pending = [];
    let file = null;
    busboy.on("field", (name, value) => { fields[name] = value; });
    busboy.on("file", (name, stream) => {
      if (file) {
        stream.resume();
        return;
      }
      const tmp = path.join(uploadDir, ".tmp", randomUUID());
      const out = fs.createWriteStream(tmp);
      let size = 0;
      let tooBig = false;
      stream.on("data", (chunk) => { size += chunk.length; });
      stream.on("limit", () => { tooBig = true; });
      stream.pipe(out);
      file = { tmp, size: () => size, tooBig: () => tooBig };
      pending.push(new Promise((done, fail) => {
        out.on("finish", done);
        out.on("error", fail);
      }));
    });
    busboy.on("error", reject);
    busboy.on("finish", () => {
      Promise.all(pending).then(() => resolve({ fields, file })).catch(reject);
    });
    req.pipe(busboy);
  });
}

app.get("/api/health", (req, res) => {
  res.json({ configured: configured(), error: configured() ? "" : "The database is not connected yet." });
});

app.get("/api/session", async (req, res, next) => {
  try {
    const session = await sessionFrom(req);
    const owner = session ? await query("select email from admins where id = 1") : null;
    res.json({ configured: configured(), email: owner && owner.rows[0] ? owner.rows[0].email : null });
  } catch (error) {
    next(error);
  }
});

app.post("/api/login", requireReady, requireCsrf, async (req, res, next) => {
  try {
    const ip = clientIp(req);
    const attempt = await query("select failures, locked_until from login_attempts where ip = $1", [ip]);
    const lockedUntil = attempt.rows[0] && attempt.rows[0].locked_until ? new Date(attempt.rows[0].locked_until) : null;
    if (lockedUntil && lockedUntil.getTime() > Date.now()) {
      return sendError(res, 429, "Too many attempts. Try again in 15 minutes.");
    }
    const email = cleanText(req.body && req.body.email, 120).toLowerCase();
    const password = String((req.body && req.body.password) || "");
    const owner = await query("select email, password_hash from admins where id = 1");
    const row = owner.rows[0];
    const passwordHash = row && email === row.email ? row.password_hash : await dummyPasswordHash();
    const matches = Boolean(row && email === row.email && await verifyPassword(password, passwordHash));
    if (!matches) {
      const failures = (attempt.rows[0] ? attempt.rows[0].failures : 0) + 1;
      const lock = failures >= LOCK_AFTER ? new Date(Date.now() + LOCK_MS) : null;
      await query(
        `insert into login_attempts (ip, failures, locked_until) values ($1, $2, $3)
         on conflict (ip) do update set failures = $2, locked_until = $3`,
        [ip, failures, lock]
      );
      return sendError(res, 401, lock ? "Too many attempts. Try again in 15 minutes." : "Email or password was not accepted.");
    }
    await query("delete from login_attempts where ip = $1", [ip]);
    await query("delete from sessions");
    const token = newToken();
    const csrf = readCookie(req, "gwan_csrf") || newToken();
    await query(
      "insert into sessions (token_hash, csrf_token, expires_at) values ($1, $2, now() + interval '12 hours')",
      [hashToken(token), csrf]
    );
    const secure = cookieSecure(req);
    res.append("Set-Cookie", serializeCookie("gwan_session", token, { maxAge: SESSION_SECONDS, httpOnly: true, secure }));
    res.append("Set-Cookie", serializeCookie("gwan_csrf", csrf, { maxAge: SESSION_SECONDS, httpOnly: false, secure }));
    res.json({ email: row.email });
  } catch (error) {
    next(error);
  }
});

app.post("/api/logout", requireCsrf, async (req, res, next) => {
  try {
    const token = readCookie(req, "gwan_session");
    if (token && configured()) await query("delete from sessions where token_hash = $1", [hashToken(token)]);
    const secure = cookieSecure(req);
    res.append("Set-Cookie", serializeCookie("gwan_session", "", { maxAge: 0, httpOnly: true, secure }));
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.get("/api/content", async (req, res, next) => {
  try {
    if (!configured()) return res.json({ configured: false, media: [], services: null, contact: null, social: null });
    const media = await query(
      `select id, kind, category, subcategory, title, description, storage_path, sort_order
       from media where published = true and category <> 'social'
       order by sort_order asc, created_at desc`
    );
    const content = await query("select data from site_content where id = 'managed'");
    const data = content.rows[0] ? content.rows[0].data : {};
    res.json({
      configured: true,
      media: media.rows.map((row) => ({
        id: row.id,
        kind: row.kind,
        category: row.category,
        subcategory: row.subcategory || null,
        title: row.title,
        description: row.description,
        url: mediaUrl(row.storage_path)
      })),
      services: data.services || null,
      contact: data.contact || null,
      social: data.social || null
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/media", requireReady, requireOwner, async (req, res, next) => {
  try {
    const media = await query("select * from media order by sort_order asc, created_at desc");
    res.json({ media: media.rows.map(present) });
  } catch (error) {
    next(error);
  }
});

app.post("/api/media", requireReady, requireOwner, requireCsrf, async (req, res, next) => {
  let tmp = "";
  try {
    const parsed = await readUpload(req);
    const title = cleanText(parsed.fields.title, 140);
    const description = cleanText(parsed.fields.description, 800);
    const category = cleanText(parsed.fields.category, 20);
    if (!parsed.file) return sendError(res, 400, "Choose a photo or video first. Nothing was uploaded.");
    tmp = parsed.file.tmp;
    if (parsed.file.tooBig() || parsed.file.size() > MAX_BYTES) {
      await fs.promises.unlink(tmp).catch(() => {});
      tmp = "";
      return sendError(res, 413, "This file is over 50 MB. Compress it and try again. Nothing was uploaded.");
    }
    if (!title) {
      await fs.promises.unlink(tmp).catch(() => {});
      tmp = "";
      return sendError(res, 400, "Add a title before uploading. Nothing was uploaded.");
    }
    if (!CATEGORIES.has(category)) {
      await fs.promises.unlink(tmp).catch(() => {});
      tmp = "";
      return sendError(res, 400, "Choose a category. Nothing was uploaded.");
    }
    let subcategory = null;
    try {
      subcategory = subcategoryFor(category, parsed.fields.subcategory, true);
    } catch (error) {
      await fs.promises.unlink(tmp).catch(() => {});
      tmp = "";
      return sendError(res, error.status || 400, error.message);
    }
    const header = Buffer.alloc(16);
    const handle = await fs.promises.open(tmp, "r");
    await handle.read(header, 0, 16, 0);
    await handle.close();
    const ext = detectType(header);
    if (!ext) {
      await fs.promises.unlink(tmp).catch(() => {});
      tmp = "";
      return sendError(res, 400, "Use a JPG, PNG, WEBP, GIF, MP4 or WEBM file. Nothing was uploaded.");
    }
    const id = randomUUID();
    const storagePath = category + "/" + id + "." + ext;
    const dest = path.join(uploadDir, storagePath);
    if (!insideUpload(dest)) return sendError(res, 400, "The file path was rejected.");
    await fs.promises.mkdir(path.dirname(dest), { recursive: true });
    await fs.promises.rename(tmp, dest);
    tmp = "";
    let inserted;
    try {
      inserted = await query(
        `insert into media (kind, category, subcategory, title, description, storage_path, published)
         values ($1, $2, $3, $4, $5, $6, $7) returning *`,
        [TYPES[ext].kind, category, subcategory, title, description, storagePath, category === "social"]
      );
    } catch (error) {
      await fs.promises.unlink(dest).catch(() => {});
      throw error;
    }
    res.status(201).json({ media: present(inserted.rows[0]) });
  } catch (error) {
    if (tmp) await fs.promises.unlink(tmp).catch(() => {});
    next(error);
  }
});

app.patch("/api/media/:id", requireReady, requireOwner, requireCsrf, async (req, res, next) => {
  try {
    if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) return sendError(res, 404, "That file was not found.");
    const current = await query("select * from media where id = $1", [req.params.id]);
    if (!current.rows[0]) return sendError(res, 404, "That file was not found.");
    const body = req.body || {};
    const title = body.title == null ? current.rows[0].title : cleanText(body.title, 140);
    const description = body.description == null ? current.rows[0].description : cleanText(body.description, 800);
    const category = body.category == null ? current.rows[0].category : cleanText(body.category, 20);
    const sortOrder = body.sortOrder == null ? current.rows[0].sort_order : Number(body.sortOrder);
    const published = body.published == null ? current.rows[0].published : body.published === true;
    let subcategory = current.rows[0].subcategory || null;
    if (category !== "wedding") subcategory = null;
    else if (body.subcategory !== undefined) {
      try {
        subcategory = subcategoryFor(category, body.subcategory, true);
      } catch (error) {
        return sendError(res, error.status || 400, error.message);
      }
    }
    if (!title) return sendError(res, 400, "A title is required. Nothing was changed.");
    if (!CATEGORIES.has(category)) return sendError(res, 400, "Choose a category. Nothing was changed.");
    if (!Number.isInteger(sortOrder) || sortOrder < -10000 || sortOrder > 10000) {
      return sendError(res, 400, "The order must be a whole number. Nothing was changed.");
    }
    const updated = await query(
      `update media set title = $1, description = $2, category = $3, subcategory = $4, sort_order = $5, published = $6, updated_at = now()
       where id = $7 returning *`,
      [title, description, category, subcategory, sortOrder, published, req.params.id]
    );
    res.json({ media: present(updated.rows[0]) });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/media/:id", requireReady, requireOwner, requireCsrf, async (req, res, next) => {
  try {
    if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) return sendError(res, 404, "That file was not found.");
    const removed = await query("delete from media where id = $1 returning storage_path", [req.params.id]);
    if (!removed.rows[0]) return sendError(res, 404, "That file was not found.");
    const target = path.join(uploadDir, removed.rows[0].storage_path);
    if (insideUpload(target)) await fs.promises.unlink(target).catch(() => {});
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.get("/api/site", requireReady, requireOwner, async (req, res, next) => {
  try {
    const content = await query("select data from site_content where id = 'managed'");
    res.json({ site: content.rows[0] ? content.rows[0].data : null });
  } catch (error) {
    next(error);
  }
});

app.put("/api/site", requireReady, requireOwner, requireCsrf, async (req, res, next) => {
  try {
    const data = cleanSite(req.body || {});
    await query(
      `insert into site_content (id, data) values ('managed', $1::jsonb)
       on conflict (id) do update set data = $1::jsonb, updated_at = now()`,
      [JSON.stringify(data)]
    );
    res.json({ site: data });
  } catch (error) {
    next(error);
  }
});

app.get("/uploads/:category/:name", async (req, res, next) => {
  try {
    const storagePath = req.params.category + "/" + req.params.name;
    if (!PATH_RE.test(storagePath)) return res.status(404).end();
    if (!configured()) return res.status(404).end();
    const found = await query("select published from media where storage_path = $1", [storagePath]);
    if (!found.rows[0]) return res.status(404).end();
    if (!found.rows[0].published) {
      const session = await sessionFrom(req);
      if (!session) return res.status(404).end();
    }
    const target = path.join(uploadDir, storagePath);
    if (!insideUpload(target) || !fs.existsSync(target)) return res.status(404).end();
    res.set("Cache-Control", found.rows[0].published ? "public, max-age=300" : "private, no-store");
    res.sendFile(target);
  } catch (error) {
    next(error);
  }
});

app.use("/assets", express.static(path.join(root, "assets"), { index: false }));
app.use("/images", express.static(path.join(root, "images"), { index: false, maxAge: "7d" }));
app.use("/videos", express.static(path.join(root, "videos"), { index: false, maxAge: "7d" }));
app.get("/", (req, res) => res.sendFile(path.join(root, "index.html")));
app.get("/index.html", (req, res) => res.sendFile(path.join(root, "index.html")));
app.get(["/admin", "/admin/", "/admin.html"], (req, res) => {
  const pathOnly = req.originalUrl.split("?")[0];
  if (pathOnly.endsWith("/")) return res.redirect(308, "/admin");
  res.set("Cache-Control", "no-store");
  res.sendFile(path.join(root, "admin.html"));
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status || 500;
  const message = status >= 500 ? "The server could not finish that request." : (error.message || "The request was rejected.");
  if (status >= 500) console.error(error);
  res.status(status).json({ error: message });
});

const port = Number(process.env.PORT || 3000);
app.listen(port, "0.0.0.0", () => {
  console.log("GWAN GRAPHER PRO listening on " + port);
  watchDatabase();
});
