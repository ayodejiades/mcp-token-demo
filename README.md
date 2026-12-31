# mcp-token-demo

A small MCP server with one risky tool, `place_trade`. Its description says it requires a token. The repository compares two ways of checking for that token:

- `openCheck` is the check [Drimer](https://github.com/ayodejiades/drimer/blob/d6c376412f3265082a3b6ea5a37e23ea2010dec4/src/mcp/server.ts) used until 31 December 2026. It only runs when a secret has been set, so a server with no secret lets everybody in.
- `closedCheck` is the repaired version. It refuses unless a real secret has been set and the caller sent it.

No real trades are placed. The tool only returns a line of text.

## Run it

```bash
npm install
npm test
```

```
original  secret set, no token       -> refused
original  secret NOT set, no token   -> TRADE PLACED: ETH
repaired  secret NOT set, no token   -> refused
repaired  secret set, no token       -> refused
repaired  secret set, right token    -> TRADE PLACED: ETH
```

`check.mjs` calls the server with the official MCP TypeScript client over HTTP. The write-up is at https://ayodejiades.vercel.app/writing/my-mcp-tool-said-it-needed-a-token
