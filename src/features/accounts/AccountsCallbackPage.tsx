import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { formatProvider } from '../../lib/providers';

const ERROR_MESSAGES: Record<string, string> = {
 invalid_state: 'The connection request expired or was tampered with. Please try again.',
 provider_denied: 'Access was not granted.',
 exchange_failed: "Couldn't complete the connection with the provider. Please try again.",
 internal_error: 'Something went wrong on our end. Please try again.',
};

// Backend redirects here after the OAuth round-trip. Note: `provider` here
// is uppercase (GMAIL/OUTLOOK), matching response bodies elsewhere — NOT
// the lowercase slug used in the connect URL's path segment.
// ?connected=true&provider=GMAIL&accountId=<id> (success)
// ?connected=false&provider=GMAIL&error=<code>  (failure)
export default function AccountsCallbackPage() {
 const [searchParams] = useSearchParams();
 const navigate = useNavigate();
 const queryClient = useQueryClient();

 useEffect(() => {
  const connected = searchParams.get('connected') === 'true';
  const errorCode = searchParams.get('error');

  if (connected) {
   queryClient.invalidateQueries({ queryKey: ['accounts'] });
  }

  navigate('/app/accounts', {
   replace: true,
   state: connected
    ? { connectedProvider: formatProvider(searchParams.get('provider')) }
    : { connectError: errorCode ? ERROR_MESSAGES[errorCode] ?? errorCode : 'Connection failed.' },
  });
 }, [searchParams, navigate, queryClient]);

 return (
  <div className="flex h-full items-center justify-center">
   <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-brand-600"></div>
  </div>
 );
}
