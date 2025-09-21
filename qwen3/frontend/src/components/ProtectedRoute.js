// src/components/ProtectedRoute.js
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '../firebase';
import { Navigate } from 'react-router-dom';

export default function ProtectedRoute({ children }) {
  const [user, loading] = useAuthState(auth);

  if (loading) return <div>Cargando...</div>;
  if (!user) return <Navigate to="/" />;

  // ✅ Acceso permitido si el usuario está autenticado
  return children;
}