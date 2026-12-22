import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { LoadError } from "./LoadError";
import { Splash } from "./Splash";
import { useGetCurrentUser } from "../hooks/queries";
import type { User } from "../lib/types";

interface LoginGateProps {
  children: (user: User) => ReactNode;
}

/**
 * Only a missing or expired login goes to the login page (lib/API.ts removes an
 * expired one). With bad signal the user stays logged in and can try again.
 */
export const LoginGate = ({ children }: LoginGateProps) => {
  const token = localStorage.getItem("token");
  const query = useGetCurrentUser(!!token);

  if (!token) return <Navigate to="/login" replace />;
  if (query.data) return <>{children(query.data)}</>;
  if (query.error) return <LoadError queries={[query]} fullScreen />;

  return <Splash />;
};
