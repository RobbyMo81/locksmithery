# LLM Vault Integration Guide

This guide explains how to integrate LLM Vault with autonomous agents (like Claude) and automation layers (like Playwright/Puppeteer).

## Architecture Overview

LLM Vault uses a two-step "Session Token" pattern to prevent actual passwords from leaking into LLM context windows.

1. **MCP Layer:** Claude uses the MCP server to *list* domains and *request* a session token.
2. **LLM Context:** Claude only ever sees the **Session Token**, never the password.
3. **Automation Layer:** A separate automation script (not the LLM) takes the token and exchanges it for the actual password via the API to perform login.

## Setup Instructions

### 1. Unlock the Vault
The API server must be running and the vault must be unlocked by a human.
```bash
# Start API
cd packages/api
pnpm dev

# Unlock via CLI or API call
curl -X POST http://localhost:3000/api/auth/unlock -H "Content-Type: application/json" -d '{"password": "your-master-password"}'
```

### 2. Configure Claude Desktop
Add the following to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "llm-vault": {
      "command": "node",
      "args": ["/path/to/locksmithery/packages/mcp-server/dist/index.js"],
      "env": {
        "VAULT_API_URL": "http://localhost:3000/api",
        "VAULT_API_TOKEN": "YOUR_JWT_TOKEN"
      }
    }
  }
}
```

### 3. Usage Pattern for Agents

1. **Discovery:** "What credentials do you have available?" -> `list_available_credentials`
2. **Request:** "I need to log into github.com" -> `get_credential_session(domain: "github.com")`
3. **Delivery:** Claude receives a UUID token and passes it to the automation tool.

## Security Considerations

- **Single Use:** Session tokens are revoked immediately after the first use.
- **Expiration:** Tokens expire automatically after 10 minutes (default).
- **Zero Knowledge:** The LLM never processes the raw password strings.
