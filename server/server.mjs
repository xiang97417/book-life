// 《穿書人生》獨立伺服器：帳號登入 + 雲端存檔 + 供應遊戲/PWA。
// 有 DATABASE_URL 用 Postgres（book_life_users / book_life_saves），
// 沒有就用本機 JSON 檔（本機開發）。零框架，pg 為唯一相依。
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GAME_DIR = path.resolve(HERE, "..");
const PORT = Number(process.env.PORT || 8791);
const HOST = process.env.HOST || "0.0.0.0";
const DATA_FILE = process.env.BOOK_LIFE_DATA || path.join(HERE, "data.json");
const TOKEN_TTL_MS = 180 * 24 * 3600 * 1000; // 180 天，更新/重開 App 不用重登
const MAX_BODY = 2 * 1024 * 1024;

/* ── 密碼與 token ── */
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}
function verifyPassword(password, stored) {
  const parts = String(stored || "").split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const hash = crypto.scryptSync(password, parts[1], 64);
  const expected = Buffer.from(parts[2], "hex");
  return hash.length === expected.length && crypto.timingSafeEqual(hash, expected);
}
const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");

/* ── 儲存層 ── */
let store;
if (process.env.DATABASE_URL) {
  const { default: pg } = await import("pg");
  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false },
    max: 4,
  });
  await pool.query(`
    CREATE TABLE IF NOT EXISTS book_life_users (
      id BIGSERIAL PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      token_hash TEXT,
      token_expires_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS book_life_saves (
      user_id BIGINT NOT NULL REFERENCES book_life_users(id) ON DELETE CASCADE,
      book_id TEXT NOT NULL DEFAULT 'book-default',
      save JSONB NOT NULL,
      save_version INT NOT NULL DEFAULT 4,
      updated_at_ms BIGINT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, book_id)
    );
    ALTER TABLE book_life_saves ADD COLUMN IF NOT EXISTS book_id TEXT NOT NULL DEFAULT 'book-default';
    DO $$ BEGIN
      IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname='book_life_saves_pkey'
                 AND pg_get_constraintdef(oid) NOT LIKE '%book_id%') THEN
        ALTER TABLE book_life_saves DROP CONSTRAINT book_life_saves_pkey;
        ALTER TABLE book_life_saves ADD PRIMARY KEY (user_id, book_id);
      END IF;
    END $$;`);
  store = {
    kind: "postgres",
    async getUser(username) {
      const r = await pool.query("SELECT * FROM book_life_users WHERE username=$1", [username]);
      return r.rows[0] || null;
    },
    async createUser(username, passwordHash) {
      const r = await pool.query(
        "INSERT INTO book_life_users(username,password_hash) VALUES($1,$2) RETURNING *",
        [username, passwordHash]);
      return r.rows[0];
    },
    async setToken(userId, tokenHash, expiresAt) {
      await pool.query("UPDATE book_life_users SET token_hash=$2, token_expires_at=$3 WHERE id=$1",
        [userId, tokenHash, new Date(expiresAt)]);
    },
    async userByToken(tokenHash) {
      const r = await pool.query(
        "SELECT * FROM book_life_users WHERE token_hash=$1 AND token_expires_at > now()", [tokenHash]);
      return r.rows[0] || null;
    },
    async getSave(userId, bookId = "book-default") {
      const r = await pool.query("SELECT * FROM book_life_saves WHERE user_id=$1 AND book_id=$2", [userId, bookId]);
      if (!r.rows[0]) return null;
      return { save: r.rows[0].save, version: r.rows[0].save_version, updatedAt: Number(r.rows[0].updated_at_ms), bookId };
    },
    async listSaves(userId) {
      const r = await pool.query(
        "SELECT book_id, save_version, updated_at_ms, save->>'bookTitle' AS title, save->>'eraId' AS era_id, save->'player'->>'name' AS player_name, (save->>'day')::int AS day FROM book_life_saves WHERE user_id=$1 ORDER BY updated_at_ms DESC",
        [userId]);
      return r.rows.map(x => ({ bookId: x.book_id, version: x.save_version, updatedAt: Number(x.updated_at_ms),
        title: x.title, eraId: x.era_id, playerName: x.player_name, day: x.day }));
    },
    async putSave(userId, save, version, updatedAt, bookId = "book-default") {
      await pool.query(
        `INSERT INTO book_life_saves(user_id,book_id,save,save_version,updated_at_ms) VALUES($1,$2,$3,$4,$5)
         ON CONFLICT(user_id,book_id) DO UPDATE SET save=EXCLUDED.save, save_version=EXCLUDED.save_version,
           updated_at_ms=EXCLUDED.updated_at_ms, updated_at=now()
         WHERE book_life_saves.updated_at_ms <= EXCLUDED.updated_at_ms`,
        [userId, bookId, JSON.stringify(save), version, updatedAt]);
      return this.getSave(userId, bookId);
    },
    async deleteSave(userId, bookId) {
      if (bookId) await pool.query("DELETE FROM book_life_saves WHERE user_id=$1 AND book_id=$2", [userId, bookId]);
      else await pool.query("DELETE FROM book_life_saves WHERE user_id=$1", [userId]);
    },
  };
} else {
  // 本機檔案模式（開發/測試）：原子寫入，永不因寫到一半損壞
  let data = { users: [], saves: {} };
  try { data = JSON.parse(fs.readFileSync(DATA_FILE, "utf8")); } catch {}
  let nextId = data.users.reduce((m, u) => Math.max(m, u.id), 0) + 1;
  const persist = () => {
    const tmp = DATA_FILE + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(data));
    fs.renameSync(tmp, DATA_FILE);
  };
  store = {
    kind: "file",
    async getUser(username) { return data.users.find(u => u.username === username) || null; },
    async createUser(username, passwordHash) {
      const u = { id: nextId++, username, password_hash: passwordHash, token_hash: null, token_expires_at: null };
      data.users.push(u); persist(); return u;
    },
    async setToken(userId, tokenHash, expiresAt) {
      const u = data.users.find(x => x.id === userId);
      if (u) { u.token_hash = tokenHash; u.token_expires_at = expiresAt; persist(); }
    },
    async userByToken(tokenHash) {
      return data.users.find(u => u.token_hash === tokenHash && u.token_expires_at > Date.now()) || null;
    },
    _books(userId) {
      const cur = data.saves[userId];
      if (!cur) { data.saves[userId] = { books: {} }; }
      else if (!cur.books) { // 舊格式遷移
        const bid = (cur.save && cur.save.bookId) || "book-default";
        data.saves[userId] = { books: { [bid]: cur } };
      }
      return data.saves[userId].books;
    },
    async getSave(userId, bookId = "book-default") {
      const books = this._books(userId);
      const s = books[bookId];
      return s ? Object.assign({}, s, { bookId }) : null;
    },
    async listSaves(userId) {
      const books = this._books(userId);
      return Object.entries(books).map(([bookId, s]) => ({ bookId, version: s.version, updatedAt: s.updatedAt,
        title: s.save && s.save.bookTitle, eraId: s.save && s.save.eraId,
        playerName: s.save && s.save.player && s.save.player.name, day: s.save && s.save.day }))
        .sort((a, b) => b.updatedAt - a.updatedAt);
    },
    async putSave(userId, save, version, updatedAt, bookId = "book-default") {
      const books = this._books(userId);
      const cur = books[bookId];
      if (!cur || cur.updatedAt <= updatedAt) {
        books[bookId] = { save, version, updatedAt }; persist();
      }
      return Object.assign({}, books[bookId], { bookId });
    },
    async deleteSave(userId, bookId) {
      if (bookId) { const books = this._books(userId); delete books[bookId]; }
      else delete data.saves[userId];
      persist();
    },
  };
}

/* ── HTTP ── */
const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".webmanifest": "application/manifest+json",
  ".json": "application/json", ".png": "image/png", ".ico": "image/x-icon" };
const PUBLIC = new Set(["index.html", "style.css", "app.js", "sw.js", "manifest.webmanifest",
  "assets/icon-192.png", "assets/icon-512.png", "assets/icon-maskable-512.png", "assets/apple-touch-icon.png"]);

function send(res, code, body, type = "application/json; charset=utf-8") {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(typeof body === "string" ? body : JSON.stringify(body));
  res.writeHead(code, {
    "Content-Type": type, "Content-Length": buf.length,
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Cache-Control": type.startsWith("application/json") ? "no-store" : "no-cache",
  });
  res.end(buf);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", c => { size += c.length; if (size > MAX_BODY) { reject(new Error("too_large")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => {
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {}); }
      catch { reject(new Error("bad_json")); }
    });
    req.on("error", reject);
  });
}
async function issueToken(user) {
  const token = crypto.randomBytes(32).toString("hex");
  await store.setToken(user.id, sha256(token), Date.now() + TOKEN_TTL_MS);
  return token;
}
async function authUser(req) {
  const m = /^Bearer\s+(.+)$/.exec(req.headers.authorization || "");
  if (!m) return null;
  return store.userByToken(sha256(m[1].trim()));
}
const validUsername = u => typeof u === "string" && u.trim().length >= 2 && u.trim().length <= 30 && !/\s/.test(u.trim()); // 無違禁詞：帳號不擋任何字詞

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://x");
    const p = url.pathname;
    if (req.method === "OPTIONS") return send(res, 204, "");
    if (p === "/health" || p === "/api/health") return send(res, 200, { ok: true, service: "book-life", storage: store.kind });

    if (p === "/api/auth/register" || p === "/api/auth/login") {
      if (req.method !== "POST") return send(res, 405, { error: "method" });
      const { username, password } = await readBody(req);
      const name = typeof username === "string" ? username.trim() : "";
      if (!validUsername(name)) return send(res, 400, { error: "帳號需 2–30 字，不能有空格" });
      if (typeof password !== "string" || password.length < 4) return send(res, 400, { error: "密碼至少 4 個字" });
      if (p.endsWith("register")) {
        if (await store.getUser(name)) return send(res, 409, { error: "這個帳號已經註冊過了，請直接按「登入」" });
        const user = await store.createUser(name, hashPassword(password));
        return send(res, 200, { token: await issueToken(user), username: name });
      }
      const user = await store.getUser(name);
      if (!user) return send(res, 404, { error: "這個帳號還沒註冊，請按「註冊新帳號」" });
      if (!verifyPassword(password, user.password_hash))
        return send(res, 401, { error: "密碼錯誤，請再確認一次" });
      return send(res, 200, { token: await issueToken(user), username: name });
    }

    if (p === "/api/books" || p === "/api/save") {
      const user = await authUser(req);
      if (!user) return send(res, 401, { error: "請先登入" });
      const validBookId = id => typeof id === "string" && /^[\w-]{1,64}$/.test(id) ? id : "book-default";
      if (p === "/api/books") {
        if (req.method !== "GET") return send(res, 405, { error: "method" });
        return send(res, 200, { books: await store.listSaves(user.id) });
      }
      if (req.method === "GET") {
        const bookId = validBookId(url.searchParams.get("bookId") || "book-default");
        const s = await store.getSave(user.id, bookId);
        return send(res, 200, s ? { save: s.save, version: s.version, updatedAt: s.updatedAt, bookId }
                                 : { save: null, version: 0, updatedAt: 0, bookId });
      }
      if (req.method === "PUT") {
        const body = await readBody(req);
        if (!body.save || typeof body.save !== "object" || !body.save.player)
          return send(res, 400, { error: "存檔格式不正確" });
        const bookId = validBookId(body.bookId || body.save.bookId || "book-default");
        const updatedAt = Number(body.updatedAt) || Date.now();
        const version = Number(body.version) || Number(body.save.version) || 4;
        const cur = await store.getSave(user.id, bookId);
        if (cur && cur.updatedAt > updatedAt)
          return send(res, 409, { error: "雲端有較新的存檔", save: cur.save, version: cur.version, updatedAt: cur.updatedAt, bookId });
        const saved = await store.putSave(user.id, body.save, version, updatedAt, bookId);
        return send(res, 200, { ok: true, updatedAt: saved.updatedAt, version: saved.version, bookId });
      }
      if (req.method === "DELETE") {
        const q = url.searchParams.get("bookId");
        await store.deleteSave(user.id, q ? validBookId(q) : null);
        return send(res, 200, { ok: true });
      }
      return send(res, 405, { error: "method" });
    }
    if (p.startsWith("/api/")) return send(res, 404, { error: "not_found" });

    // 靜態遊戲檔案（白名單，伺服器程式碼不對外）
    const rel = p === "/" ? "index.html" : decodeURIComponent(p.slice(1));
    if (!PUBLIC.has(rel)) return send(res, 404, "Not found", "text/plain; charset=utf-8");
    const file = path.join(GAME_DIR, rel);
    fs.readFile(file, (err, buf) => {
      if (err) return send(res, 404, "Not found", "text/plain; charset=utf-8");
      send(res, 200, buf, MIME[path.extname(file)] || "application/octet-stream");
    });
  } catch (e) {
    if (e.message === "too_large") return send(res, 413, { error: "存檔太大" });
    if (e.message === "bad_json") return send(res, 400, { error: "格式錯誤" });
    console.error(e);
    send(res, 500, { error: "伺服器錯誤，請稍後再試" });
  }
});
server.listen(PORT, HOST, () => console.log(`book-life server on ${HOST}:${PORT} storage=${store.kind}`));
