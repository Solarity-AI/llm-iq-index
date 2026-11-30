// The local server behind `npm start` (scripts/serve.mjs): a malformed address must not stop it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { request } from "node:http";
import { siteServer } from "../scripts/serve.mjs";

/** GET a raw path (no URL clean-up, so "/%" reaches the server as typed). */
const get = (port, path) => new Promise((resolve, reject) => {
  request({ host: "127.0.0.1", port, path, agent: false }, res => {
    res.resume();
    res.on("end", () => resolve({ status: res.statusCode, type: res.headers["content-type"] }));
  }).on("error", reject).end();
});

test("npm start: a malformed address gets 400 and the server keeps serving; images and text get their real types", async t => {
  const server = siteServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const { port } = server.address();
  assert.equal((await get(port, "/%")).status, 400);
  assert.equal((await get(port, "/")).status, 200, "still up after the bad request");
  assert.deepEqual(await get(port, "/og.png"), { status: 200, type: "image/png" });
  assert.deepEqual(await get(port, "/robots.txt"), { status: 200, type: "text/plain; charset=utf-8" });
  assert.deepEqual(await get(port, "/sitemap.xml"), { status: 200, type: "application/xml; charset=utf-8" });
  assert.equal((await get(port, "/..%2f..%2fsecret")).status, 403, "nothing outside the site folder");
  assert.equal((await get(port, "/nope.html")).status, 404);
});
