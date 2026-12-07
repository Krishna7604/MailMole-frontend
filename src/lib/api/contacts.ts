import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';

export interface Contact {
  id: number;
  email: string;
  name: string | null;
  isRestricted: boolean;
}

// Address book (powers restricted-contact search in settings).
export const useContacts = (q: string) => {
  return useQuery<Contact[]>({
    queryKey: ['contacts', q],
    queryFn: async () => {
      const params = q ? `?q=${encodeURIComponent(q)}` : '';
      const response = await apiClient.get<{ contacts: Contact[] }>(`/contacts${params}`);
      return response.contacts;
    },
  });
};

export const useRestrictedContacts = () => {
  return useQuery<Contact[]>({
    queryKey: ['contacts', 'restricted'],
    queryFn: async () => {
      const response = await apiClient.get<{ contacts: Contact[] }>('/contacts?restricted=true');
      return response.contacts;
    },
  });
};

export const useSetRestricted = () => {
  const queryClient = useQueryClient();

  return useMutation<Contact, Error, { contactId: number; restricted: boolean }>({
    mutationFn: async ({ contactId, restricted }) => {
      const response = await apiClient.patch<{ contact: Contact }>(`/contacts/${contactId}`, {
        restricted,
      });
      return response.contact;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      // Restricting purges AI labels/summaries server-side — refresh threads.
      queryClient.invalidateQueries({ queryKey: ['threads'] });
      queryClient.invalidateQueries({ queryKey: ['thread'] });
    },
  });
};
