export interface Credential {
  id: string;                // UUID v4
  domain: string;            // github.com, aws.amazon.com
  username: string;          // Email or username
  password: string;          // Encrypted at rest
  notes?: string;            // Optional notes (encrypted)
  tags?: string[];           // Categorization
  createdAt: number;         // Unix timestamp
  updatedAt: number;         // Unix timestamp
  lastUsedAt?: number;       // Tracking usage
}

export interface EncryptedCredential {
  domain: string;        // Plaintext for search
  username: string;      // Plaintext for listing
  encrypted: string;     // Base64 encrypted payload
  iv: string;            // Base64 initialization vector
  authTag: string;       // Base64 authentication tag
  createdAt: number;
  updatedAt: number;
}

export interface VaultFile {
  version: string;           // Schema version (1.0.0)
  salt: string;              // Base64 Argon2 salt
  credentials: {
    [id: string]: EncryptedCredential;
  };
}

export interface SessionToken {
  tokenId: string;          // Unique identifier
  credentialId: string;     // Which credential this unlocks
  domain: string;           // For validation
  agentId: string;          // Which LLM agent requested
  issuedAt: number;         // Unix timestamp
  expiresAt: number;        // Typically 5-15 minutes
}
