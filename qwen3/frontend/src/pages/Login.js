// src/pages/Login.js
import React, { useState } from 'react';
import { auth } from '../firebase';
import { 
  signInWithEmailAndPassword, 
  sendPasswordResetEmail 
} from 'firebase/auth';

import { Link, useNavigate } from 'react-router-dom'; // ✅ Importa useNavigate


const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate(); // ✅ Hook para redirigir
  // Función para iniciar sesión
  const handleLogin = async (e) => {
    e.preventDefault(); // ✅ Previene el comportamiento por defecto
    setError(''); // Limpia errores anteriores

    try {
      await signInWithEmailAndPassword(auth, email, password);
      console.log('✅ Inicio de sesión exitoso');
      navigate('/barrios'); // ✅ Redirige a la página de barrios
      // El ProtectedRoute debería redirigir a /barrios
      
    } catch (err) {
      console.error('Error al iniciar sesión:', err.code, err.message);
      switch (err.code) {
        case 'auth/invalid-credential':
          setError('Correo o contraseña incorrectos.');
          break;
        case 'auth/user-disabled':
          setError('El usuario ha sido deshabilitado.');
          break;
        case 'auth/wrong-password':
          setError("Correo o contraseña incorrectos.");
          break;
        case 'auth/user-not-found':
          setError("Usuario no encontrado. Verifica el correo.");
          break;
        case 'auth/invalid-email':
          setError("Correo inválido.");
          break;
        case 'auth/wrong-password':
          setError('Contraseña incorrecta.');
          break;
        default:
          setError('Error al iniciar sesión. Intenta de nuevo.');
      }
    }
  };

  // Función para recuperar contraseña
  const handleForgotPassword = async () => {
    if (!email) {
      setError("Ingresa tu correo para recuperar la contraseña");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      alert("Se ha enviado un correo de recuperación.");
      setError(""); // Limpia el error
    } catch (err) {
      console.error("❌ Error al enviar correo:':", err.code, err.message);
      if (err.code === 'auth/user-not-found') {
        setError("No hay ningún usuario con este correo.");
      } else {
        setError("Error al enviar correo de recuperación.");
      }
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <div className="w-full max-w-md p-8 space-y-6 bg-white rounded shadow">
        <h2 className="text-2xl font-bold text-center">Iniciar Sesión</h2>
        
        <form onSubmit={handleLogin} className="space-y-4">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-2 border rounded"
            required
          />
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 border rounded"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
            >
              {showPassword ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              )}
            </button>
          </div>
         
          <button type="submit" className="w-full px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">
            Ingresar
          </button>

          <button
            type="button"
            onClick={handleForgotPassword}
            className="w-full px-4 py-2 bg-red-500 text-white rounded hover:bg-red-700"
          >
            ¿Olvidaste tu contraseña?
          </button>

          <Link to="/register" className="block w-full px-4 py-2 text-center bg-blue-500 text-white rounded hover:bg-blue-700">
            Registrarse
          </Link>
        </form>

        {error && <p className="text-red-500 text-sm mt-4">{error}</p>}
      </div>
    </div>
  );
};

export default Login;