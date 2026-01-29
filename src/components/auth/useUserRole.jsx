import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';

/**
 * Custom hook to fetch and manage user role
 * Returns: { user, isAdmin, isLoading, error }
 */
export function useUserRole() {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchUser() {
      try {
        setIsLoading(true);
        const currentUser = await base44.auth.me();
        setUser(currentUser);
        setError(null);
      } catch (err) {
        setError(err);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    }

    fetchUser();
  }, []);

  const isAdmin = user?.role === 'admin';

  return { user, isAdmin, isLoading, error };
}