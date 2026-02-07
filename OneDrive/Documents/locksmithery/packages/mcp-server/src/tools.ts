import { Tool } from '@modelcontextprotocol/sdk/types.js';

const API_BASE_URL = process.env.VAULT_API_URL || 'http://localhost:3000/api';

/**
 * Returns the list of tools available through this MCP server.
 */
export function registerTools(): Tool[] {
  return [
    {
      name: 'list_available_credentials',
      description: 'List domains with stored credentials in the vault',
      inputSchema: {
        type: 'object',
        properties: {
          filter: { type: 'string', description: 'Optional domain filter' },
        },
      },
    },
    {
      name: 'get_credential_session',
      description: 'Request a time-limited session token for a domain. LLM will NOT see the password.',
      inputSchema: {
        type: 'object',
        properties: {
          domain: { type: 'string', description: 'Domain needing credentials' },
          purpose: { type: 'string', description: 'Why credentials are needed' },
        },
        required: ['domain'],
      },
    },
    {
      name: 'validate_session_token',
      description: 'Check if a session token is still valid',
      inputSchema: {
        type: 'object',
        properties: {
          sessionToken: { type: 'string', description: 'The token to validate' },
        },
        required: ['sessionToken'],
      },
    },
  ];
}

/**
 * Handles tool execution requests.
 */
export async function handleToolCall(name: string, args: any) {
  switch (name) {
    case 'list_available_credentials':
      return await listCredentials(args.filter);
    case 'get_credential_session':
      return await getSession(args.domain, args.purpose);
    case 'validate_session_token':
      return await validateToken(args.sessionToken);
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

async function listCredentials(filter?: string) {
  try {
    // Note: This requires an internal API key or being unlocked.
    // For MVP, we might assume the API is locally accessible or use a simple auth token.
    const response = await fetch(`${API_BASE_URL}/credentials`, {
      headers: { 'Authorization': `Bearer ${process.env.VAULT_API_TOKEN || ''}` }
    });

    if (!response.ok) {
      const error = await response.json();
      return {
        content: [{ type: 'text', text: `Error: ${error.error?.message || 'Failed to list credentials'}. Is the vault unlocked?` }],
        isError: true,
      };
    }

    const data = await response.json();
    let domains = data.credentials.map((c: any) => c.domain);

    if (filter) {
      domains = domains.filter((d: string) => d.includes(filter));
    }

    return {
      content: [{ type: 'text', text: `Available domains: ${domains.join(', ')}` }],
    };
  } catch (error) {
    return {
      content: [{ type: 'text', text: `Connection error: ${error instanceof Error ? error.message : 'Unknown error'}` }],
      isError: true,
    };
  }
}

async function getSession(domain: string, purpose?: string) {
  try {
    const response = await fetch(`${API_BASE_URL}/sessions/request`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.VAULT_API_TOKEN || ''}`
      },
      body: JSON.stringify({ domain, agentId: 'claude-mcp' }),
    });

    if (!response.ok) {
      const error = await response.json();
      return {
        content: [{ type: 'text', text: `Error: ${error.error?.message || 'Failed to request session'}` }],
        isError: true,
      };
    }

    const data = await response.json();
    return {
      content: [{
        type: 'text',
        text: `Session token generated for ${domain}.
Token: ${data.sessionToken}
Expires at: ${new Date(data.expiresAt).toLocaleTimeString()}
Use this token with the automation layer to inject credentials.`
      }],
    };
  } catch (error) {
    return {
      content: [{ type: 'text', text: `Connection error: ${error instanceof Error ? error.message : 'Unknown error'}` }],
      isError: true,
    };
  }
}

async function validateToken(sessionToken: string) {
  try {
    const response = await fetch(`${API_BASE_URL}/sessions/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionToken }),
    });

    const data = await response.json();
    return {
      content: [{
        type: 'text',
        text: data.valid
          ? `Token is VALID for ${data.domain}. Expires in ${Math.round(data.expiresIn / 1000)} seconds.`
          : 'Token is INVALID or EXPIRED.'
      }],
    };
  } catch (error) {
    return {
      content: [{ type: 'text', text: `Connection error: ${error instanceof Error ? error.message : 'Unknown error'}` }],
      isError: true,
    };
  }
}
