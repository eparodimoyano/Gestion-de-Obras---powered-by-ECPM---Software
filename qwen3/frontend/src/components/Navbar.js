// src/components/Navbar.js
import { Link } from 'react-router-dom';
import { useState } from 'react';
import React from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { useNavigate } from 'react-router-dom';


export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/');
      console.log('✅ Sesión cerrada correctamente');
    } catch (error) {
      console.error('❌ Error al cerrar sesión:', error);
      alert('No se pudo cerrar la sesión. Intenta nuevamente.');
    }
  };
  return (
    <nav className="bg-blue-950 text-white p-4 shadow-md">
      <div className="container mx-auto flex flex-wrap items-center justify-between">
        {/* Logo y título */}
        <Link to="/barrios" className="flex items-center space-x-2 hover:text-primary transition">
          <img src="/images/logo.png" alt="Logo EPCM Software" className="h-16" />
          <span className="text-xl font-bold">Gestión de Obras</span>
        </Link>

        {/* Botón menú móvil */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="md:hidden text-light focus:outline-none"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        {/* Menú de navegación */}
        <div className={`${isOpen ? 'block' : 'hidden'} md:flex md:items-center space-y-2 md:space-y-0 md:space-x-6 mt-4 md:mt-0`}>
          <Link
            to="/barrios"
            className="block hover:text-primary transition"
            onClick={() => setIsOpen(false)}
          >
          
            Barrios
          </Link>
          <button
            onClick={handleLogout}
            className="bg-green-700 hover:bg-green-900 px-4 py-2 rounded transition w-full md:w-auto"
          >
            🔐 Cerrar Sesión

          </button>
        </div>
      </div>
    </nav>
  );
}