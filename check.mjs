// Calls place_trade over real MCP, with and without a token, against both checks.
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { start, openCheck, closedCheck } from "./server.mjs";

async function attempt(check, secret, token) {
  const http = await start(check, secret);
  const url = new URL(`http://127.0.0.1:${http.address().port}/mcp`);
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const client = new Client({ name: "check", version: "0.1.0" });
  try {
    await client.connect(new StreamableHTTPClientTransport(url, { requestInit: { headers } }));
    const { tools } = await client.listTools();
    assert.match(tools[0].description, /Requires bearer auth/);
    const out = await client.callTool({ name: "place_trade", arguments: { asset: "ETH" } });
    return out.content[0].text;
  } catch {
    return "refused";
  } finally {
    await client.close().catch(() => {});
    http.close();
  }
}

const rows = [
  ["original", "secret set, no token",     openCheck,   "s3", undefined, "refused"],
  ["original", "secret NOT set, no token", openCheck,   undefined, undefined, "TRADE PLACED: ETH"],
  ["repaired", "secret NOT set, no token", closedCheck, undefined, undefined, "refused"],
  ["repaired", "secret set, no token",     closedCheck, "s3", undefined, "refused"],
  ["repaired", "secret set, right token",  closedCheck, "s3", "s3", "TRADE PLACED: ETH"],
];
for (const [name, setup, check, secret, token, expected] of rows) {
  const got = await attempt(check, secret, token);
  assert.equal(got, expected);
  console.log(`${name.padEnd(9)} ${setup.padEnd(26)} -> ${got}`);
}
console.log("all 5 cases behaved as described");
process.exit(0);
