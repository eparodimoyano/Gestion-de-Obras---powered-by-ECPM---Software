// src/App.js
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Barrios from './pages/Barrios';
import ObrasPorBarrio from './pages/ObrasPorBarrio';
import DetalleObra from './pages/DetalleObra';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';


function App() {
  return (
    <Router>
      <Navbar /> {/* ← Aquí */}
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/barrios" element={
          <ProtectedRoute>
            <Barrios />
          </ProtectedRoute>
        } />
        <Route path="/barrio/:barrio" element={
          <ProtectedRoute>
            <ObrasPorBarrio />
          </ProtectedRoute>
        } />
        <Route path="/obra/:id_obra" element={
          <ProtectedRoute>
            <DetalleObra />
          </ProtectedRoute>
        } />
      </Routes>
    </Router>
  );
}

export default App;