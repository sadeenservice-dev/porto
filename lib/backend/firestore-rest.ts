import firebaseConfig from '../../firebase-applet-config.json';
import { BackendError } from './errors';

export type FirestoreRestValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }
  | { timestampValue: string }
  | { arrayValue: { values?: FirestoreRestValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreRestValue> } };

export interface FirestoreRestDocument {
  name?: string;
  fields?: Record<string, FirestoreRestValue>;
  createTime?: string;
  updateTime?: string;
}

export interface FirestoreRunQueryRow {
  document?: FirestoreRestDocument;
}

export interface FirestoreFetchOptions {
  idToken?: string;
  revalidate?: number;
  tags?: string[];
  timeoutMs?: number;
}

export function getFirestoreDocumentsBaseUrl(): {
  baseUrl: string;
  keyParam: string;
} | null {
  const { projectId, firestoreDatabaseId, apiKey } = firebaseConfig;
  if (!projectId || !firestoreDatabaseId) {
    return null;
  }

  const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/${encodeURIComponent(firestoreDatabaseId)}/documents`;
  const keyParam = apiKey ? `?key=${encodeURIComponent(apiKey)}` : '';
  return { baseUrl, keyParam };
}

export function decodeFirestoreValue(
  value: FirestoreRestValue | undefined
): unknown {
  if (!value || typeof value !== 'object') return undefined;
  if ('stringValue' in value) return value.stringValue;
  if ('booleanValue' in value) return value.booleanValue;
  if ('doubleValue' in value) return value.doubleValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('timestampValue' in value) return value.timestampValue;
  if ('nullValue' in value) return null;
  if ('arrayValue' in value) {
    return (value.arrayValue.values ?? []).map((item) =>
      decodeFirestoreValue(item)
    );
  }
  if ('mapValue' in value) {
    return decodeFirestoreFields(value.mapValue.fields);
  }
  return undefined;
}

export function decodeFirestoreFields(
  fields: Record<string, FirestoreRestValue> | undefined
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  if (!fields) return result;
  for (const [key, val] of Object.entries(fields)) {
    result[key] = decodeFirestoreValue(val);
  }
  return result;
}

export function encodeFirestoreValue(value: unknown): FirestoreRestValue {
  if (value === null || value === undefined) {
    return { nullValue: null };
  }
  if (value instanceof Date) {
    return { timestampValue: value.toISOString() };
  }
  if (typeof value === 'boolean') {
    return { booleanValue: value };
  }
  if (typeof value === 'number') {
    if (Number.isInteger(value)) {
      return { integerValue: String(value) };
    }
    return { doubleValue: value };
  }
  if (typeof value === 'string') {
    return { stringValue: value };
  }
  if (Array.isArray(value)) {
    return {
      arrayValue: {
        values: value.map((item) => encodeFirestoreValue(item)),
      },
    };
  }
  if (typeof value === 'object') {
    return {
      mapValue: {
        fields: encodeFirestoreFields(value as Record<string, unknown>),
      },
    };
  }
  return { stringValue: String(value) };
}

export function encodeFirestoreFields(
  record: Record<string, unknown>
): Record<string, FirestoreRestValue> {
  const fields: Record<string, FirestoreRestValue> = {};
  for (const [key, val] of Object.entries(record)) {
    if (val !== undefined) {
      fields[key] = encodeFirestoreValue(val);
    }
  }
  return fields;
}

async function executeFirestoreFetch(
  url: string,
  init: RequestInit & { next?: { revalidate?: number; tags?: string[] } },
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } catch (error) {
    throw new BackendError(
      'DATABASE_UNAVAILABLE',
      'Database service is temporarily unavailable.',
      503,
      { cause: error }
    );
  } finally {
    clearTimeout(timer);
  }
}

function buildHeaders(
  idToken?: string,
  withJsonBody = false
): Record<string, string> {
  const headers: Record<string, string> = {};
  if (withJsonBody) {
    headers['Content-Type'] = 'application/json';
  }
  if (idToken) {
    headers['Authorization'] = `Bearer ${idToken}`;
  }
  return headers;
}

export async function firestoreGetDocument(
  documentPath: string,
  options: FirestoreFetchOptions = {}
): Promise<FirestoreRestDocument | null> {
  const config = getFirestoreDocumentsBaseUrl();
  if (!config) return null;

  const url = `${config.baseUrl}/${documentPath}${config.keyParam}`;
  const isCacheable = !options.idToken && options.revalidate !== undefined;

  const response = await executeFirestoreFetch(
    url,
    {
      method: 'GET',
      headers: buildHeaders(options.idToken, false),
      ...(isCacheable
        ? { next: { revalidate: options.revalidate, tags: options.tags } }
        : { cache: 'no-store' }),
    },
    options.timeoutMs ?? 2500
  );

  if (response.status === 404) {
    return null;
  }
  if (response.status === 401 || response.status === 403) {
    throw new BackendError('FORBIDDEN', 'Access denied by database policy.', response.status);
  }
  if (!response.ok) {
    throw new BackendError(
      'DATABASE_UNAVAILABLE',
      'Unable to read record from database.',
      503
    );
  }

  return (await response.json()) as FirestoreRestDocument;
}

export async function firestoreRunQuery(
  structuredQuery: Record<string, unknown>,
  options: FirestoreFetchOptions = {}
): Promise<FirestoreRestDocument[]> {
  const config = getFirestoreDocumentsBaseUrl();
  if (!config) return [];

  const url = `${config.baseUrl}:runQuery${config.keyParam}`;
  const isCacheable = !options.idToken && options.revalidate !== undefined;

  const response = await executeFirestoreFetch(
    url,
    {
      method: 'POST',
      headers: buildHeaders(options.idToken, true),
      body: JSON.stringify({ structuredQuery }),
      ...(isCacheable
        ? { next: { revalidate: options.revalidate, tags: options.tags } }
        : { cache: 'no-store' }),
    },
    options.timeoutMs ?? 2500
  );

  if (response.status === 401 || response.status === 403) {
    throw new BackendError('FORBIDDEN', 'Access denied by database policy.', response.status);
  }
  if (!response.ok) {
    throw new BackendError(
      'DATABASE_UNAVAILABLE',
      'Unable to query records from database.',
      503
    );
  }

  const rows = (await response.json()) as FirestoreRunQueryRow[];
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((row): row is { document: FirestoreRestDocument } =>
      Boolean(row.document?.fields)
    )
    .map((row) => row.document);
}

/**
 * Commits a single document write with true Firestore server timestamps via `:commit`
 * so `request.time` security rule checks succeed cleanly from server-side routes.
 */
export async function firestoreCommitDocument(params: {
  documentPath: string;
  fields: Record<string, unknown>;
  serverTimestampFields?: string[];
  exists?: boolean;
  updateMask?: string[];
  idToken?: string;
  timeoutMs?: number;
}): Promise<void> {
  const config = getFirestoreDocumentsBaseUrl();
  if (!config) {
    throw new BackendError(
      'DATABASE_UNAVAILABLE',
      'Database configuration is missing.',
      503
    );
  }

  const { projectId, firestoreDatabaseId } = firebaseConfig;
  const fullDocName = `projects/${projectId}/databases/${firestoreDatabaseId}/documents/${params.documentPath}`;

  const write: Record<string, unknown> = {
    update: {
      name: fullDocName,
      fields: encodeFirestoreFields(params.fields),
    },
  };

  if (params.exists !== undefined) {
    write.currentDocument = { exists: params.exists };
  }

  if (params.updateMask && params.updateMask.length > 0) {
    write.updateMask = { fieldPaths: params.updateMask };
  }

  if (params.serverTimestampFields && params.serverTimestampFields.length > 0) {
    write.updateTransforms = params.serverTimestampFields.map((fieldPath) => ({
      fieldPath,
      setToServerValue: 'REQUEST_TIME',
    }));
  }

  const url = `${config.baseUrl}:commit${config.keyParam}`;
  const response = await executeFirestoreFetch(
    url,
    {
      method: 'POST',
      headers: buildHeaders(params.idToken, true),
      body: JSON.stringify({ writes: [write] }),
      cache: 'no-store',
    },
    params.timeoutMs ?? 4000
  );

  if (response.status === 401 || response.status === 403) {
    throw new BackendError(
      'FORBIDDEN',
      'Database rejected this write under security policy.',
      response.status
    );
  }

  if (!response.ok) {
    throw new BackendError(
      'DATABASE_UNAVAILABLE',
      'Unable to persist changes to the database right now.',
      503
    );
  }
}

export async function firestoreDeleteDocument(
  documentPath: string,
  idToken: string
): Promise<void> {
  const config = getFirestoreDocumentsBaseUrl();
  if (!config) {
    throw new BackendError(
      'DATABASE_UNAVAILABLE',
      'Database configuration is missing.',
      503
    );
  }

  const url = `${config.baseUrl}/${documentPath}${config.keyParam}`;
  const response = await executeFirestoreFetch(
    url,
    {
      method: 'DELETE',
      headers: buildHeaders(idToken, false),
      cache: 'no-store',
    },
    3500
  );

  if (response.status === 404) return;
  if (response.status === 401 || response.status === 403) {
    throw new BackendError('FORBIDDEN', 'Admin permission required.', response.status);
  }
  if (!response.ok) {
    throw new BackendError(
      'DATABASE_UNAVAILABLE',
      'Unable to delete record from database.',
      503
    );
  }
}
