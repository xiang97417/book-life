// 本機測試：啟動伺服器（檔案模式、暫存資料檔），驗證註冊/登入/雲端存檔往返。
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert";

const port = 18791;
const dataFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "book-life-")), "data.json");
const env = { ...process.env, PORT: String(port), HOST: "127.0.0.1", BOOK_LIFE_DATA: dataFile };
delete env.DATABASE_URL;
const proc = spawn(process.execPath, ["server.mjs"], { cwd: import.meta.dirname, env, stdio: "pipe" });
const base = `http://127.0.0.1:${port}`;
let passed = 0;
const ok = (cond, name) => { assert(cond, name); passed++; console.log("✓", name); };

async function call(method, p, body, token) {
  const r = await fetch(base + p, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, json: await r.json().catch(() => null) };
}
try {
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(base + "/health"); if (r.ok) break; } catch {}
    await new Promise(r => setTimeout(r, 100));
  }
  const health = await (await fetch(base + "/health")).json();
  ok(health.ok && health.storage === "file", "health（檔案模式）");

  const page = await fetch(base + "/");
  ok(page.status === 200 && (await page.text()).includes("穿書人生"), "供應遊戲頁面");
  ok((await fetch(base + "/server/server.mjs")).status === 404, "伺服器程式碼不對外");

  let r = await call("POST", "/api/auth/register", { username: "云卿", password: "secret1" });
  ok(r.status === 200 && r.json.token, "註冊成功取得 token");
  const token = r.json.token;

  r = await call("POST", "/api/auth/register", { username: "云卿", password: "secret1" });
  ok(r.status === 409, "重複註冊被拒");
  r = await call("POST", "/api/auth/login", { username: "云卿", password: "wrong-pass" });
  ok(r.status === 401, "密碼錯誤被拒");
  r = await call("POST", "/api/auth/login", { username: "云卿", password: "secret1" });
  ok(r.status === 200 && r.json.token && r.json.token !== token, "登入成功並換新 token");
  const token2 = r.json.token;

  r = await call("GET", "/api/save");
  ok(r.status === 401, "未登入不能讀雲端存檔");
  r = await call("GET", "/api/save", null, token2);
  ok(r.status === 200 && r.json.save === null, "新帳號雲端無存檔");

  const save = { version: 3, eraId: "ancient", day: 5, savedAt: 2000, player: { name: "云卿", money: 8888 } };
  r = await call("PUT", "/api/save", { save, version: 3, updatedAt: 2000 }, token2);
  ok(r.status === 200 && r.json.updatedAt === 2000, "上傳雲端存檔");
  r = await call("GET", "/api/save", null, token2);
  ok(r.json.save.player.money === 8888 && r.json.updatedAt === 2000, "讀回雲端存檔一致");

  const older = { ...save, savedAt: 1000, player: { name: "云卿", money: 1 } };
  r = await call("PUT", "/api/save", { save: older, version: 3, updatedAt: 1000 }, token2);
  ok(r.status === 409 && r.json.save.player.money === 8888, "較舊存檔不覆蓋雲端（回傳較新者）");

  const newer = { ...save, savedAt: 3000, player: { name: "云卿", money: 9999 } };
  r = await call("PUT", "/api/save", { save: newer, version: 3, updatedAt: 3000 }, token2);
  ok(r.status === 200, "較新存檔可覆蓋");
  r = await call("GET", "/api/save", null, token2);
  ok(r.json.save.player.money === 9999, "雲端已更新為較新存檔");

  // 密碼只存 scrypt 雜湊
  const raw = fs.readFileSync(dataFile, "utf8");
  ok(raw.includes("scrypt:") && !raw.includes("secret1"), "密碼以 scrypt 雜湊保存、無明文");
  ok(!raw.includes(token2), "token 只存雜湊");

  // 多本書：各自獨立雲端存檔
  const bookA = { version: 4, bookId: "book-a", bookTitle: "別墅人生", eraId: "modern", day: 2, savedAt: 4000, player: { name: "云卿", money: 500000 } };
  const bookB = { version: 4, bookId: "book-b", bookTitle: "侯門風雲", eraId: "ancient", day: 9, savedAt: 4000, player: { name: "阿卿", money: 5000 } };
  r = await call("PUT", "/api/save", { save: bookA, bookId: "book-a", version: 4, updatedAt: 4000 }, token2);
  ok(r.status === 200 && r.json.bookId === "book-a", "上傳第一本書");
  r = await call("PUT", "/api/save", { save: bookB, bookId: "book-b", version: 4, updatedAt: 4000 }, token2);
  ok(r.status === 200, "上傳第二本書");
  r = await call("GET", "/api/books", null, token2);
  ok(r.status === 200 && r.json.books.length >= 2, "書架列表列出多本書");
  r = await call("GET", "/api/save?bookId=book-a", null, token2);
  ok(r.json.save.player.money === 500000, "讀第一本不被第二本覆蓋");
  r = await call("DELETE", "/api/save?bookId=book-b", null, token2);
  ok(r.status === 200, "刪除單本書");
  r = await call("GET", "/api/save?bookId=book-a", null, token2);
  ok(r.json.save && r.json.save.bookTitle === "別墅人生", "刪一本不影響另一本");

  r = await call("DELETE", "/api/save", null, token2);
  ok(r.status === 200, "刪除雲端存檔");
  r = await call("GET", "/api/save", null, token2);
  ok(r.json.save === null, "刪除後雲端為空");

  // 1.5.0 登入錯誤講人話 + 無違禁詞
  r = await call("POST", "/api/auth/login", { username: "沒註冊的人", password: "secret1" });
  ok(r.status === 404 && r.json.error.includes("還沒註冊"), "未註冊帳號提示先註冊");
  r = await call("POST", "/api/auth/login", { username: "云卿", password: "wrong-pass" });
  ok(r.status === 401 && r.json.error.includes("密碼錯誤"), "密碼錯誤明確提示");
  r = await call("POST", "/api/auth/register", { username: "云卿", password: "secret1" });
  ok(r.status === 409 && r.json.error.includes("直接按"), "重複註冊提示直接登入");
  const apiHealth = await (await fetch(base + "/api/health")).json();
  ok(apiHealth.ok, "/api/health 也可喚醒檢查");
  r = await call("POST", "/api/auth/register", { username: "幹話王", password: "abcd" });
  ok(r.status === 200 && r.json.token, "帳號無違禁詞、4字密碼可註冊");

  console.log(`\nALL PASS (${passed} 項)`);
} finally {
  proc.kill();
}
