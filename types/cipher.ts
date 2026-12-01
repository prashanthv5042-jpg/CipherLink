export type CipherMapping = Record<string, string>;

export interface StoredCipherDraft {
  name: string;
  mapping: CipherMapping;
  expiresInDays: number | null;
}

export interface CreatedCipherResponse {
  publicId: string;
  name: string;
  createdAt: string;
  expiresAt: string | null;
  sharePath: string;
  shareUrl: string;
}

export interface PublicCipherData {
  publicId: string;
  name: string;
  mapping: CipherMapping;
  createdAt: string;
  expiresAt: string | null;
}

export interface ValidationIssue {
  letter?: string;
  message: string;
}

export interface MappingValidationResult {
  valid: boolean;
  errors: string[];
  letterErrors: Record<string, string>;
  duplicateSymbols: string[];
  warnings: string[];
}

export interface CipherTransformResult {
  ok: boolean;
  output: string;
  error?: string;
  unknownSymbols?: Array<{ symbol: string; index: number }>;
  stats: {
    totalCodePoints: number;
    substitutedCount: number;
    preservedCount: number;
  };
}
