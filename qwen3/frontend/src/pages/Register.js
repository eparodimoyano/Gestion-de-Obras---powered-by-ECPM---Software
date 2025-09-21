// src/pages/Register.js
import React, { useState } from 'react';
import { auth } from '../firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';



const Register = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const handleRegister = async (e) => {
    
    e.preventDefault();
    
    try {
      await createUserWithEmailAndPassword(auth, email, password);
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

      console.error('Error al registrar usuario:', error.message);

    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <div className="w-full max-w-md p-10 space-y-5 bg-white rounded shadow">
        <h2 className="text-2xl font-bold text-center">Registro de Usuario</h2>
        <form onSubmit={handleRegister} className="space-y-3">
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-4 py-2 border rounded"
          required
        />
        <input
          type="password"
          placeholder="Contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full px-4 py-2 border rounded"
          required
        />

        {/* Botón de registro */}
        <button
          type="submit"
          className="w-full block px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
        >
          Registrarse
        </button>

        {/* Botón de login (Link estilizado como botón) */}
        <Link
          to="/"
          className="w-full block text-center px-4 py-2 bg-red-500 text-white rounded hover:bg-red-700"
        >
          Ya tengo cuenta
        </Link>
      </form>
      </div>
    </div>
  );
};

export default Register;
