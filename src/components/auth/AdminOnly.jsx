import React from 'react';
import { useUserRole } from './useUserRole';

/**
 * Wrapper component that only renders children for admin users
 * Usage: <AdminOnly><Button>Delete</Button></AdminOnly>
 */
export function AdminOnly({ children, fallback = null }) {
  const { isAdmin, isLoading } = useUserRole();

  if (isLoading) return fallback;
  if (!isAdmin) return fallback;

  return <>{children}</>;
}