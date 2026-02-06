// Create a file: src/components/RoleAccess.jsx
import React from "react";
import { isAdmin } from "./roleUtils";

export default function RoleAccess({ children, fallback = null }) {
  if (isAdmin()) {
    return <>{children}</>;
  }
  return fallback;
}
