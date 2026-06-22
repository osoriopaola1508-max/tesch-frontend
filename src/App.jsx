// src/App.jsx
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast'; 
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './routes/ProtectedRoute';

// Importamos las pantallas
import { Login } from './pages/login/Login';
import { DashboardAdmin } from './pages/admin/DashboardAdmin';
import { DashboardDocente } from './pages/docente/DashboardDocente';
import { DashboardAlumno } from './pages/alumno/DashboardAlumno';

function App() {
  return (
    <AuthProvider> 
      {/* Colocamos el Toaster aquí para que las alertas se vean en toda la app */}
      <Toaster position="top-right" reverseOrder={false} />
      
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          
          {/* CORRECCIÓN: Se añaden ambas variantes (mayúsculas y minúsculas) para romper el bucle */}
          <Route path="/admin" element={
            <ProtectedRoute allowedRoles={['ADMIN', 'admin']}>
              <DashboardAdmin />
            </ProtectedRoute>
          } />
          
          <Route path="/docente" element={
            <ProtectedRoute allowedRoles={['DOCENTE', 'docente', 'profesor']}>
              <DashboardDocente />
            </ProtectedRoute>
          } />
          
          <Route path="/alumno" element={
            <ProtectedRoute allowedRoles={['ALUMNO', 'alumno']}>
              <DashboardAlumno />
            </ProtectedRoute>
          } />

          {/* Ruta comodín por si intentan meter una URL rota */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;