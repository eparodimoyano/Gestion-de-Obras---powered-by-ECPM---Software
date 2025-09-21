// src/pages/ObrasPorBarrio.js
import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';

export default function ObrasPorBarrio() {
  const { barrio } = useParams(); // ← Recibe el parámetro con %20
  const decodedBarrio = decodeURIComponent(barrio); // ✅ Lo convierte a "BARRIO 20"
  
  const [obras, setObras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [token, setToken] = useState('');
  const navigate = useNavigate();

  // Obtener token del usuario autenticado
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const idToken = await user.getIdToken();
        setToken(idToken);
      } else {
        navigate('/');
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  // Cargar obras desde el backend
  useEffect(() => {
    if (!token) return;

    fetch('http://localhost:8000/api/obras', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    })
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => {
        console.log('Datos recibidos:', data);
        // Filtrar por barrio (ignorando mayúsculas y decodificando)
        const obrasFiltradas = data.filter(obra =>
          obra.barrio?.trim().toUpperCase() === decodedBarrio.trim().toUpperCase()
        );
        setObras(obrasFiltradas);
      })
      .catch(err => {
        console.error('❌ Error al cargar obras:', err);
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [decodedBarrio, token]); // ✅ Usa decodedBarrio

  if (loading) return <div>Cargando obras para {decodedBarrio}...</div>;
  if (error) return <div>Error: {error}</div>;
  if (obras.length === 0) return <div>No se encontraron obras para {decodedBarrio}.</div>;

  return (
  <div className="container mx-auto px-4 py-8">
    <h1 className="text-3xl font-bold mb-6">Obras - {decodedBarrio}</h1>
    
    <div className="overflow-x-auto">
      <table className="min-w-full bg-white border border-gray-300 rounded-lg shadow">
        <thead>
          <tr className="bg-gray-100">
            <th className="py-2 px-4 border-b">ID</th>
            <th className="py-2 px-4 border-b">Obra</th>
            <th className="py-2 px-4 border-b">Contratista</th>
            <th className="py-2 px-4 border-b">LP/CD</th>
          </tr>
        </thead>
        <tbody>
          {obras.map(obra => (
            <tr
              key={obra.id_obra}
              className="hover:bg-gray-50 cursor-pointer text-center"
              onClick={() => navigate(`/obra/${obra.id_obra}`)}
            >
              <td className="py-2 px-4 border-b">{obra.id_obra}</td>
              <td className="py-2 px-4 border-b">{obra.nombre}</td>
              <td className="py-2 px-4 border-b">{obra.contratista}</td>
              <td className="py-2 px-4 border-b">{obra.lp_cd || "Sin LP/CD"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    <button
      onClick={() => navigate('/barrios')}
      className="mt-6 bg-green-700 text-white px-6 py-2 rounded hover:bg-gray-800"
    >
      ← Volver a Barrios
    </button>
  </div>
);
}