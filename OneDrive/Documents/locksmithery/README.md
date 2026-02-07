# LLM Vault

**The LLM-First Password Manager for Autonomous Agents.**

LLM Vault is a secure, encrypted credential store designed specifically for autonomous agents and LLM-based workflows. It prevents sensitive passwords from leaking into LLM context windows while allowing agents to programmatically request time-limited session tokens for web and API access.

## Features

- 🔐 **Zero-Knowledge Encryption:** Master password never leaves your machine.
- 🏗️ **Programmatic Access:** Built from the ground up for LLM agent integration.
- 🎫 **Session Token Pattern:** LLMs only see UUID tokens, never actual passwords.
- 🔌 **MCP Integration:** Native support for Claude Desktop and Model Context Protocol.
- 🛠️ **Developer Friendly:** Clean CLI and REST API.

## Project Structure

- `packages/core`: Encryption engine and vault logic.
- `packages/cli`: Command-line interface for vault management.
- `packages/api`: REST API for session management.
- `packages/mcp-server`: MCP server for Claude Desktop integration.

## Quick Start

### 1. Install
```bash
pnpm install
pnpm build
```

### 2. Initialize Vault
```bash
cd packages/cli
node dist/index.js init
```

### 3. Add Credential
```bash
node dist/index.js add github.com
```

### 4. Start API Server
```bash
cd ../api
pnpm dev
```

## Documentation

- [Technical Architecture](./PROJECT.md)
- [Integration Guide](./docs/integration-guide.md)
- [Security Model](./PROJECT.md#security-architecture)

## License

MIT
