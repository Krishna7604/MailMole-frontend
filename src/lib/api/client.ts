import type { AuthResponse } from '../../types/auth';
import { useAuthStore } from '../../store/useAuthStore';

// The backend serves all API routes under the /api prefix (see backend
// src/main.ts setGlobalPrefix('api')), and in prod serves the SPA shell on
// the same origin — so a relative base works everywhere. Precedence:
// 1. window.__API_BASE__ (set by the backend EJS shell), 2. API_BASE_URL
// baked in at webpack build time, 3. '/api'. In dev the webpack-dev-server
// proxies /api -> http://localhost:3123.
declare const process: { env: { API_BASE_URL?: string } };
const API_BASE_URL =
  (typeof window !== 'undefined' && (window as unknown as { __API_BASE__?: string }).__API_BASE__) ||
  (typeof process !== 'undefined' && process.env.API_BASE_URL) ||
  '/api';

interface ApiResponse<T> {
  success: boolean;
  statusCode: number;
  data: T;
  timestamp: string;
}

// Errors say what happened AND what to do — never a bare status code.
/** An HTTP failure that keeps its status, so callers can tell e.g. 503 "feature off" from other errors. */
export class HttpError extends Error {
  readonly status: number;
  constructor(status: number) {
    super(friendlyHttpError(status));
    this.status = status;
    this.name = 'HttpError';
  }
}

function friendlyHttpError(status: number): string {
  if (status === 400) return 'That request was invalid — check the details and try again.';
  if (status === 401) return 'Your session expired — sign in again.';
  if (status === 403) return 'You don’t have access to that — it may belong to another account.';
  if (status === 404) return 'That wasn’t found — it may have been moved or deleted.';
  if (status === 409) return 'That already exists — nothing new was created.';
  if (status === 422) return 'Some fields need attention — check the form and try again.';
  if (status === 429) return 'Too many requests — wait a moment and try again.';
  if (status >= 500) return 'Something went wrong on our side — try again in a bit.';
  return 'Something went wrong — try again.';
}

class ApiClient {
  // Single-flight refresh: N queries 401ing at once (e.g. every query after
  // a full page reload, when only the refresh token survived) must share ONE
  // refresh call. Refresh tokens rotate single-use — a second concurrent
  // refresh with the same token 401s and logs the user out.
  private refreshInFlight: Promise<void> | null = null;

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const accessToken = useAuthStore.getState().accessToken;
    
    const headers = new Headers(options.headers);
    headers.set('Content-Type', 'application/json');
    
    if (accessToken) {
      headers.set('Authorization', `Bearer ${accessToken}`);
    }
    
    const config: RequestInit = {
      ...options,
      headers,
    };
    
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    
    if (!response.ok) {
      if (response.status === 401) {
        // Attempt token refresh
        await this.refreshToken();
        // Retry the request with new token
        const newAccessToken = useAuthStore.getState().accessToken;
        if (newAccessToken) {
          headers.set('Authorization', `Bearer ${newAccessToken}`);
          const retryResponse = await fetch(`${API_BASE_URL}${endpoint}`, config);
          if (!retryResponse.ok) {
            throw new HttpError(retryResponse.status);
          }
          const retryResult: ApiResponse<T> = await retryResponse.json();
          return retryResult.data;
        }
      }
      throw new HttpError(response.status);
    }
    
    const result: ApiResponse<T> = await response.json();
    return result.data;
  }
  
  private refreshToken(): Promise<void> {
    if (!this.refreshInFlight) {
      this.refreshInFlight = this.doRefresh().finally(() => {
        this.refreshInFlight = null;
      });
    }
    return this.refreshInFlight;
  }

  private async doRefresh(): Promise<void> {
    const refreshToken = useAuthStore.getState().refreshToken;
    if (!refreshToken) {
      useAuthStore.getState().logout();
      throw new Error('No refresh token available');
    }
    
    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });
      
      if (!response.ok) {
        useAuthStore.getState().logout();
        throw new Error('Failed to refresh token');
      }
      
      const result: ApiResponse<AuthResponse> = await response.json();
      useAuthStore.getState().refreshTokens(
        result.data.accessToken,
        result.data.refreshToken
      );
    } catch (error) {
      useAuthStore.getState().logout();
      throw error;
    }
  }
  
  public async post<T>(endpoint: string, data: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Raw streaming POST (SSE): caller reads response.body. Retries once
  // through /auth/refresh on 401 like request() does.
  public async postStream(endpoint: string, data: any, signal?: AbortSignal): Promise<Response> {
    const accessToken = useAuthStore.getState().accessToken;

    const headers = new Headers();
    headers.set('Content-Type', 'application/json');
    headers.set('Accept', 'text/event-stream');
    if (accessToken) {
      headers.set('Authorization', `Bearer ${accessToken}`);
    }

    let response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
      signal,
    });

    if (response.status === 401) {
      await this.refreshToken();
      const newAccessToken = useAuthStore.getState().accessToken;
      if (newAccessToken) {
        headers.set('Authorization', `Bearer ${newAccessToken}`);
        response = await fetch(`${API_BASE_URL}${endpoint}`, {
          method: 'POST',
          headers,
          body: JSON.stringify(data),
          signal,
        });
      }
    }
    if (!response.ok || !response.body) {
      throw new HttpError(response.status);
    }
    return response;
  }
  
  // Authenticated binary GET (attachments): a plain <a href> can't carry the
  // bearer token, so fetch the bytes and let the caller turn them into a
  // download or object URL. Retries once through /auth/refresh on 401.
  public async getBlob(endpoint: string): Promise<Blob> {
    const doFetch = () => {
      const headers = new Headers();
      const token = useAuthStore.getState().accessToken;
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return fetch(`${API_BASE_URL}${endpoint}`, { headers });
    };
    let response = await doFetch();
    if (response.status === 401) {
      await this.refreshToken();
      response = await doFetch();
    }
    if (!response.ok) {
      let detail = '';
      try {
        const body = (await response.json()) as { error?: unknown };
        if (typeof body.error === 'string') detail = body.error;
      } catch {
        /* not JSON */
      }
      throw new Error(detail || friendlyHttpError(response.status));
    }
    return response.blob();
  }

  public async get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint);
  }
  
  public async patch<T>(endpoint: string, data: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }
  
  public async put<T>(endpoint: string, data: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  public async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'DELETE',
    });
  }
}

export const apiClient = new ApiClient();