import { SessionToken } from '@llm-vault/core';
import { randomUUID } from 'crypto';

export class SessionManager {
  private tokens: Map<string, SessionToken> = new Map();

  /**
   * Creates a new session token for a specific credential and domain.
   */
  public createSession(
    credentialId: string,
    domain: string,
    agentId: string,
    ttlMinutes: number = 10
  ): SessionToken {
    const tokenId = randomUUID();
    const now = Date.now();
    const expiresAt = now + ttlMinutes * 60 * 1000;

    const session: SessionToken = {
      tokenId,
      credentialId,
      domain,
      agentId,
      issuedAt: now,
      expiresAt,
    };

    this.tokens.set(tokenId, session);
    return session;
  }

  /**
   * Validates a session token. Returns the session if valid, null otherwise.
   */
  public validateSession(tokenId: string): SessionToken | null {
    const session = this.tokens.get(tokenId);
    if (!session) return null;

    if (Date.now() > session.expiresAt) {
      this.tokens.delete(tokenId);
      return null;
    }

    return session;
  }

  /**
   * Revokes a session token.
   */
  public revokeSession(tokenId: string): void {
    this.tokens.delete(tokenId);
  }

  /**
   * Removes all expired tokens from memory.
   */
  public cleanup(): void {
    const now = Date.now();
    for (const [tokenId, session] of this.tokens.entries()) {
      if (now > session.expiresAt) {
        this.tokens.delete(tokenId);
      }
    }
  }
}

export const globalSessionManager = new SessionManager();
