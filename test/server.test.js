const test = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const net = require("node:net");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

test("API stores requests and protects admin endpoints", async (t) => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "az-exchange-test-"));
  const portServer = net.createServer();
  await new Promise((resolve, reject) => {
    portServer.once("error", reject);
    portServer.listen(0, "127.0.0.1", resolve);
  });
  const port = portServer.address().port;
  await new Promise(resolve => portServer.close(resolve));

  const token = "test-only-admin-token-0123456789-abcdef";
  const child = spawn(process.execPath, [path.join(__dirname, "..", "server.js")], {
    env: {
      ...process.env,
      PORT: String(port),
      HOST: "127.0.0.1",
      DATABASE_PATH: path.join(tempDir, "requests.sqlite"),
      ADMIN_API_TOKEN: token
    },
    stdio: "ignore"
  });

  t.after(async () => {
    if (child.exitCode === null) {
      await new Promise(resolve => {
        child.once("exit", resolve);
        child.kill("SIGTERM");
      });
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  const baseUrl = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(`${baseUrl}/api/health`);
      if (response.ok) { ready = true; break; }
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.equal(ready, true, "API server should start");

  const payload = {
    requestType: "خرید ارز",
    currency: "دلار آمریکا (USD)",
    amount: 250,
    contactMethod: "تلفن",
    contact: "+989121234567",
    note: "درخواست آزمایشی",
    consent: true
  };

  const invalid = await fetch(`${baseUrl}/api/requests`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, consent: false })
  });
  assert.equal(invalid.status, 400);

  const createdResponse = await fetch(`${baseUrl}/api/requests`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  assert.equal(createdResponse.status, 201);
  const created = await createdResponse.json();
  assert.ok(created.request.id);

  const unauthorized = await fetch(`${baseUrl}/api/admin/requests`);
  assert.equal(unauthorized.status, 401);

  const headers = { "X-Admin-Token": token };
  const listResponse = await fetch(`${baseUrl}/api/admin/requests`, { headers });
  assert.equal(listResponse.status, 200);
  const list = await listResponse.json();
  assert.equal(list.requests.length, 1);
  assert.equal(list.requests[0].id, created.request.id);

  const updateResponse = await fetch(`${baseUrl}/api/admin/requests/${created.request.id}`, {
    method: "PATCH",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ status: "در حال بررسی" })
  });
  assert.equal(updateResponse.status, 200);

  const refreshed = await fetch(`${baseUrl}/api/admin/requests`, { headers });
  const refreshedData = await refreshed.json();
  assert.equal(refreshedData.requests[0].status, "در حال بررسی");
});
