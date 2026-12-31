// A small MCP server with one risky tool. `openCheck` is the token check from
// Drimer (src/mcp/server.ts). `closedCheck` is the repaired version.
import express from "express";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";

const DEFAULT = "dev-secret-change-in-prod";

// Refuses only when a secret was configured. No secret means no check.
export const openCheck = (secret, header) =>
  !(secret && secret !== DEFAULT) || header === `Bearer ${secret}`;

// Refuses unless a real secret was configured and the caller sent it.
export const closedCheck = (secret, header) =>
  Boolean(secret) && secret !== DEFAULT && header === `Bearer ${secret}`;

const tool = {
  name: "place_trade",
  description: "Place a trade. Requires bearer auth when deployed.",
  inputSchema: { type: "object", properties: { asset: { type: "string" } }, required: ["asset"] },
};

function mcp() {
  const server = new Server({ name: "demo", version: "0.1.0" }, { capabilities: { tools: {} } });
  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: [tool] }));
  server.setRequestHandler(CallToolRequestSchema, async (req) => ({
    content: [{ type: "text", text: `TRADE PLACED: ${req.params.arguments.asset}` }],
  }));
  return server;
}

export function start(allowed, secret) {
  const app = express();
  app.use(express.json());
  app.post("/mcp", async (req, res) => {
    const risky = req.body?.params?.name === "place_trade";
    if (risky && !allowed(secret, req.headers.authorization)) {
      return res.status(401).json({ error: "place_trade needs a token" });
    }
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    await mcp().connect(transport);
    await transport.handleRequest(req, res, req.body);
  });
  return new Promise((ok) => { const s = app.listen(0, "127.0.0.1", () => ok(s)); });
}
