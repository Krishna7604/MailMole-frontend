import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import type { EmailAccount, ConnectAccountResponse } from '../../types/accounts';

// Get all connected accounts
export const useAccounts = () => {
  return useQuery<EmailAccount[]>({
    queryKey: ['accounts'],
    queryFn: async () => {
      // Backend wraps the list: GET /accounts -> data: { accounts: [...] }
      const response = await apiClient.get<{ accounts: EmailAccount[] }>('/accounts');
      return response.accounts;
    },
    // Health (last sync, errors) changes without any user action; the socket
    // covers most of it, this covers the "sync went quiet" case.
    refetchInterval: 60_000,
  });
};

// Start an OAuth connection: POST /accounts/connect/:provider returns a URL
// to redirect the browser to (the provider's consent screen). The provider
// path segment is lowercase ('gmail'|'outlook'); the Account.provider field
// returned elsewhere is uppercase ('GMAIL'|'OUTLOOK') — different casing by
// design, per the backend contract.
export const useConnectAccount = () => {
  return useMutation<ConnectAccountResponse, Error, 'gmail' | 'outlook'>({
    mutationFn: (provider) =>
      apiClient.post<ConnectAccountResponse>(`/accounts/connect/${provider}`, {}),
    onSuccess: (data) => {
      window.location.href = data.url;
    },
  });
};

// Disconnect an account
export const useDisconnectAccount = () => {
  const queryClient = useQueryClient();

  return useMutation<void, Error, number>({
    mutationFn: async (accountId) => {
      await apiClient.delete<void>(`/accounts/${accountId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
    },
  });
};
