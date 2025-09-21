// src/pages/DetalleObra.js
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LabelList,
} from 'recharts';

export default function DetalleObra() {
  const { id_obra } = useParams();
  const [obra, setObra] = useState(null);
  const [token, setToken] = useState('');
  const [archivos, setArchivos] = useState([]);
  const navigate = useNavigate();

  // Obtener token del usuario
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

  // Cargar detalle de la obra
  useEffect(() => {
    if (!token || !id_obra) return;

    fetch(`http://localhost:8000/api/obras/${id_obra}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    })
      .then((res) => {
        if (!res.ok) throw new Error('Obra no encontrada');
        return res.json();
      })
      .then((data) => {
        console.log('✅ Detalle de obra:', data);
        setObra(data);
      })
      .catch((err) => {
        console.error('❌ Error al cargar obra:', err);
        setObra(null);
      });
  }, [id_obra, token]);

  // Función para cargar archivos subidos
  const cargarArchivos = async () => {
    try {
      const idToken = await auth.currentUser.getIdToken();
      const res = await fetch(`http://localhost:8000/api/obras/uploads/list/${id_obra}`, {
        headers: { 'Authorization': `Bearer ${idToken}` },
      });
      if (res.ok) {
        const lista = await res.json();
        setArchivos(lista);
      }
    } catch (err) {
      console.error('❌ Error al cargar archivos:', err);
    }
  };

  // Cargar archivos cuando la obra esté lista
  useEffect(() => {
    if (obra && token) {
      cargarArchivos();
    }
  }, [obra, token, cargarArchivos]); // ✅ Ahora incluye 'cargarArchivos'

  // Función para subir archivo
  const handleUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      const idToken = await auth.currentUser.getIdToken();
      const res = await fetch(`http://localhost:8000/api/obras/${id_obra}/upload`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${idToken}` },
        body: formData,
      });

      if (!res.ok) throw new Error('Error en la respuesta del servidor');

      const data = await res.json();
      alert(`✅ ${data.filename} subido con éxito`);
      cargarArchivos(); // Refrescar lista
    } catch (err) {
      console.error('❌ Error al subir archivo:', err);
      alert('❌ Error al subir el archivo');
    }
  };

  // Función para descargar PDF
  const descargarPDF = () => {
    const input = document.getElementById('grafico-avances');
    if (!input) return;

    html2canvas(input, { scale: 2, useCORS: true }).then((canvas) => {
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('landscape', 'mm', 'a4');
      const width = pdf.internal.pageSize.getWidth();
      const contentWidth = width - 40;
      const contentHeight = (canvas.height * contentWidth) / canvas.width;

      // Logo
      const logo = new Image();
      logo.src = '/logo.png';
      logo.onload = () => {
        pdf.addImage(logo, 'PNG', 20, 10, 30, 40);
        agregarContenido();
      };
      logo.onerror = () => agregarContenido();

      const agregarContenido = () => {
        // Título
        pdf.setFontSize(16);
        pdf.setTextColor(0, 102, 204);
        pdf.text('Sistema de Gestión de Obras', 55, 20);
        pdf.setFontSize(12);
        pdf.setTextColor(100, 100, 100);
        pdf.text('EPCM Software', 55, 30);

        // Línea
        pdf.setDrawColor(200, 200, 200);
        pdf.line(20, 55, width - 20, 55);

        // Datos de la obra
        pdf.setFontSize(12);
        pdf.setTextColor(0, 0, 0);
        pdf.text(`Obra: ${obra.nombre}`, 20, 60);
        pdf.setFontSize(10);
        pdf.text(`ID: ${obra.id_obra} | Contratista: ${obra.contratista}`, 20, 67);
        pdf.text(`Barrio: ${obra.barrio} | Fecha: ${new Date().toLocaleDateString()}`, 20, 74);

        // Avances
        pdf.setFontSize(12);
        pdf.text(`Avance Acumulado: ${(obra.avance_acumulado * 100).toFixed(2)}%`, 20, 89);
        pdf.text(`Avance Mensual: ${(obra.avance_mensual * 100).toFixed(2)}%`, 20, 96);
        pdf.text(`Fecha de Última Medición: ${obra.fecha_avance}`, 20, 103);

        // Línea antes del gráfico
        pdf.setDrawColor(200, 200, 200);
        pdf.line(20, 108, width - 20, 108);

        // Gráfico
        pdf.addImage(imgData, 'PNG', 20, 113, contentWidth, contentHeight);

        // Pie de página
        const pageCount = pdf.internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
          pdf.setPage(i);
          pdf.setFontSize(8);
          pdf.setTextColor(150, 150, 150);
          pdf.text(
            `Informe generado desde EPCM Software - Página ${i}`,
            width - 70,
            pdf.internal.pageSize.getHeight() - 10
          );
        }

        pdf.save(`avances-${obra.id_obra}.pdf`);
      };
    }).catch(err => {
      console.error('❌ Error al generar PDF:', err);
    });
  };

  // Mostrar carga mientras se obtienen los datos
  if (!obra) {
    return <div>Cargando detalle de obra...</div>;
  }

  const avances = Array.isArray(obra.avances) ? obra.avances : [];

  // Filtrar avances reales
  const datosReal = [];
  let ultimoValor = null;
  for (const dato of avances) {
    if (dato.real !== ultimoValor) {
      datosReal.push(dato);
      ultimoValor = dato.real;
    }
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Encabezado */}
      <div className="bg-grey-300 p-6 rounded shadow mb-8">
        <h1 className="text-3xl font-bold text-gray-800">{obra.nombre}</h1>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-sm">
          <div>
            <strong>ID:</strong> {obra.id_obra}
            <br />
            <strong>Barrio:</strong> {obra.barrio}
          </div>
          <div>
            <strong>Contratista:</strong> {obra.contratista}
            <br />
            <strong>LP/CD:</strong> {obra.lp_cd || 'No asignado'}
          </div>
          <div>
          <strong>Fecha de Inicio:</strong>{" "}
          {new Date(obra.fecha_inicio)
            .toLocaleDateString("es-ES", {
              day: "2-digit",
              month: "short",
              year: "2-digit",
            })
            .replace(/\s/g, "-")   // reemplaza espacios por guiones
            .replace(/^\w/, (c) => c.toUpperCase())}

            <br />
            <strong>Fecha de Fin Contractual:</strong> {" "}
            {new Date(obra.fecha_fin_original)
            .toLocaleDateString("es-ES", {
              day: "2-digit",
              month: "short",
              year: "2-digit",
            })
            .replace(/\s/g, "-")   // reemplaza espacios por guiones
            .replace(/^\w/, (c) => c.toUpperCase())}
            <br />
            <strong>Plazo Original:</strong> {obra.plazo_obra}
          </div>
          <div>
            <strong>Avance Acumulado:</strong> {(obra.avance_acumulado * 100).toFixed(2)}%
            <br />
            <strong>Avance Mensual:</strong> {(obra.avance_mensual * 100).toFixed(2)}%
            <br />
            <strong>Fecha de Última Medición:</strong> {obra.fecha_avance}
          </div>
        </div>
      </div>

      {/* Gráfico de Avances */}
      {avances.length > 0 ? (
        <div id="grafico-avances" className="bg-white p-6 rounded shadow mb-8">
          <h2 className="text-2xl font-semibold mb-4">
            COMPARATIVA ENTRE PLAN DE TRABAJOS VIGENTE, ENVOLVENTES DE PLIEGO Y AVANCE REAL
          </h2>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={avances} margin={{ top: 5, right: 20, bottom: 30, left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="fecha"
                tickFormatter={(value) => value}
                interval={0}
                angle={-45}
                textAnchor="end"
                height={70}
              />
              <YAxis 
                tickFormatter={(value) => `${(value * 100).toFixed(2)}%`}
                label={{
                  value: 'Porcentaje de Avance',
                  angle: -90,
                  position: 'insideLeft',
                  dx: -45,
                }}
              />
              <Tooltip formatter={(value) => [`${(value * 100).toFixed(2)}%`]} />
              <Legend />

              <Line
                type="monotone"
                dataKey="minima"
                name="Mínima"
                stroke="#3182CE"
                strokeDasharray="5 5"
                dot={{ r: 4, fill: '#3182CE' }}
                activeDot={{ r: 6, fill: '#3182CE' }}
              />
              <Line
                type="monotone"
                dataKey="maxima"
                name="Máxima"
                stroke="#3182CE"
                strokeDasharray="5 5"
                dot={{ r: 4, fill: '#3182CE' }}
                activeDot={{ r: 6, fill: '#3182CE' }}
              />
              <Line
                type="monotone"
                dataKey="esperado"
                name="Plan Vigente"
                stroke="#0caf3dff"
                dot={{ r: 4, fill: '#0caf3dff' }}
                activeDot={{ r: 6, fill: '#0caf3dff' }}
              />
              <Line
                type="monotone"
                dataKey="real"
                name="Real"
                stroke="#E53E3E"
                dot={{ r: 5, fill: '#E53E3E', stroke: '#fff', strokeWidth: 2 }}
                activeDot={{ r: 8, fill: '#E53E3E', stroke: '#fff', strokeWidth: 3 }}
                data={datosReal}
              >
                <LabelList
                  dataKey="real"
                  position="top"
                  formatter={(value) => `${(value * 100).toFixed(2)}%`}
                  fill="#E53E3E"
                  fontSize={12}
                />
              </Line>
            </LineChart>
          </ResponsiveContainer>

          {/* Botón de descarga */}
          <button
            onClick={descargarPDF}
            className="mt-4 bg-blue-600 hover:bg-blue-800 text-white px-6 py-1 rounded transition btn-descarga"
          >
            📄 Descargar como PDF
          </button>
        </div>
      ) : (
        <div className="bg-white p-6 rounded shadow mb-8">
          <h2 className="text-2xl font-semibold mb-4">Avances</h2>
          <p className="text-gray-500">No hay datos de avances para esta obra.</p>
        </div>
      )}

      {/* Sección de archivos */}
      <div className="bg-white p-6 rounded shadow mb-8">
        <h2 className="text-2xl font-semibold mb-4">Documentos y Planos</h2>
        <div className="mb-4">
          <label className="block mb-2 text-sm font-medium text-gray-700">
            Subir nuevo archivo
          </label>
          <input
            type="file"
            onChange={handleUpload}
            className="block w-full text-sm text-gray-500
              file:mr-4 file:py-2 file:px-4
              file:rounded-full file:border-0
              file:text-sm file:font-semibold
              file:bg-blue-50 file:text-blue-700
              hover:file:bg-blue-100"
          />
        </div>

        <ul className="space-y-2">
          {archivos.length > 0 ? (
            archivos.map((archivo, i) => (
              <li key={i} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                <span className="text-sm truncate">{archivo.name}</span>
                <a
                  href={archivo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline text-sm font-medium"
                >
                  Descargar
                </a>
              </li>
            ))
          ) : (
            <li className="text-gray-500 text-sm">No hay archivos subidos.</li>
          )}
        </ul>
      </div>

      {/* Ampliaciones */}
      <div className="bg-white p-6 rounded shadow mb-8">
        <h2 className="text-2xl font-semibold mb-4">Ultima Ampliación de Plazo</h2>
        <ul className="list-disc pl-5 space-y-2">
          {obra.ampliaciones.length > 0 ? (
            obra.ampliaciones.map((amp, i) => (
              <li key={i} className="text-gray-700">
                {amp}
              </li>
            ))
          ) : (
            <li className="text-gray-500">No hay ampliaciones registradas.</li>
          )}
        </ul>
      </div>

      {/* Secciones */}
      <div className="bg-white p-6 rounded shadow">
        <h2 className="text-2xl font-semibold mb-6">Documentos y Secciones</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <button className="bg-blue-950 text-white py-3 px-4 rounded hover:bg-green-700 transition">
            Aprobaciones
          </button>
          <button className="bg-blue-950 text-white py-3 px-4 rounded hover:bg-green-700 transition">
            Plan/Curva
          </button>
          <button className="bg-blue-950 text-white py-3 px-4 rounded hover:bg-green-700 transition">
            Avances
          </button>
          <button className="bg-blue-950 text-white py-3 px-4 rounded hover:bg-green-700 transition">
            Ampliaciones estudiadas
          </button>
          <button className="bg-blue-950 text-white py-3 px-4 rounded hover:bg-green-700 transition">
            Planos
          </button>
          <button className="bg-blue-950 text-white py-3 px-4 rounded hover:bg-green-700 transition">
            Pliegos
          </button>
        </div>
      </div>

      {/* Botón volver */}
      <button
        onClick={() => navigate('/barrios')}
        className="mt-6 bg-green-700 text-white px-6 py-2 rounded hover:bg-gray-800"
      >
        ← Volver
      </button>
    </div>
  );
}