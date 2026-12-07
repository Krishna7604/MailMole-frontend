import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../lib/api/client';
import { useAuthStore } from '../../store/useAuthStore';
import type { LoginRequest, RegisterRequest, AuthResponse } from '../../types/auth';

export const useLogin = () => {
  const login = useAuthStore((state) => state.login);
  
  return useMutation({
    mutationFn: (credentials: LoginRequest) => 
      apiClient.post<AuthResponse>('/auth/login', credentials),
    onSuccess: (data) => {
      login(data.user, data.accessToken, data.refreshToken);
    },
  });
};

export const useRegister = () => {
  const login = useAuthStore((state) => state.login);
  
  return useMutation({
    mutationFn: (userData: RegisterRequest) => 
      apiClient.post<AuthResponse>('/auth/register', userData),
    onSuccess: (data) => {
      login(data.user, data.accessToken, data.refreshToken);
    },
  });
};

export const useLogout = () => {
  const logout = useAuthStore((state) => state.logout);
  const queryClient = useQueryClient();

  return () => {
    logout();
    // Drop every cached thread/account/etc. so the next login never
    // flashes the previous user's inbox.
    queryClient.clear();
  };
};

export const useForgotPassword = () => {
  return useMutation({
    mutationFn: (email: string) =>
      apiClient.post<{ ok: boolean }>('/auth/forgot-password', { email }),
  });
};

export const useResetPassword = () => {
  return useMutation({
    mutationFn: ({ token, newPassword }: { token: string; newPassword: string }) =>
      apiClient.post<{ ok: boolean }>('/auth/reset-password', { token, newPassword }),
  });
};