import { Navigate, Outlet, useLocation } from "react-router-dom"
import { useAuthStore } from "../store/authStore.js"

export default function ProtectedRoute({ adminOnly = false}){
    const user = useAuthStore((s) => s.user);
    const location = useLocation();

    if(!user) return <Navigate to="/login" state={{ from: location }} replace />
    if( adminOnly && user.role !== "ADMIN") return <Navigate to="/" replace />
    return <Outlet />;
}