import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { LoginGate } from "./LoginGate";

export const AdminRoute = ({ children }: { children: ReactNode }) => (
  <LoginGate>
    {(user) =>
      user.role === "ADMIN" ? (
        children
      ) : (
        <Navigate to="/staff/penjualan" replace />
      )
    }
  </LoginGate>
);
