import type { ImportResult, ImportUploadResponse } from '@csv-importer/shared';

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000').replace(/\/+$/, '');

export class ApiClientError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

async function parseErrorResponse(res: Response): Promise<never> {
  let message = `Request failed with status ${res.status}`;
  let code: string | undefined;
  try {
    const body = await res.json();
    message = body?.error?.message ?? message;
    code = body?.error?.code;
  } catch {
    // response wasn't JSON — fall back to the generic message above
  }
  throw new ApiClientError(message, res.status, code);
}

export async function uploadCsv(file: File): Promise<ImportUploadResponse> {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${API_URL}/api/v1/imports`, { method: 'POST', body: formData });
  if (!res.ok) await parseErrorResponse(res);
  return (await res.json()) as ImportUploadResponse;
}

export async function getImportResult(jobId: string): Promise<ImportResult> {
  const res = await fetch(`${API_URL}/api/v1/imports/${jobId}`);
  if (!res.ok) await parseErrorResponse(res);
  return (await res.json()) as ImportResult;
}

export function getImportStreamUrl(jobId: string): string {
  return `${API_URL}/api/v1/imports/${jobId}/stream`;
}
