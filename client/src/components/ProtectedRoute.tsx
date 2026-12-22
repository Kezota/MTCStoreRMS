import { Outlet } from "react-router-dom";
import { LoginGate } from "./LoginGate";

export const ProtectedRoute = () => <LoginGate>{() => <Outlet />}</LoginGate>;
