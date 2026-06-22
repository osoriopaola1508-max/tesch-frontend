// src/components/ProtectedRoute.jsx
import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const ProtectedRoute = ({ children, rolRequerido }) => {
  const { user } = useAuth();

  // COUPLER DE SEGURIDAD: Si React está lento, leemos directamente el disco duro
  const sesionDiscoDuro = JSON.parse(localStorage.getItem('sesion_usuario'));
  
  // Usamos el usuario en memoria, o en su defecto, el del disco duro
  const usuarioActivo = user || sesionDiscoDuro;

  // 1. Si no hay ningún usuario autenticado en ningún lado, al login de inmediato
  if (!usuarioActivo) {
    return <Navigate to="/login" replace />;
  }

  // 2. Si la ruta pide un rol específico (ej: 'admin' o 'docente')
  if (rolRequerido) {
    // Validamos de forma flexible para el docente (por si tu app usa 'docente' o 'profesor')
    if (rolRequerido === 'docente') {
      const esDocente = usuarioActivo.rol === 'docente' || usuarioActivo.tipo === 'profesor' || usuarioActivo.rol === 'profesor';
      if (!esDocente) {
        return <Navigate to="/login" replace />;
      }
    } else {
      // Para admin y alumno, validación de texto exacta
      if (usuarioActivo.rol !== rolRequerido) {
        return <Navigate to="/login" replace />;
      }
    }
  }

  // Si pasa todas las aduanas de seguridad, renderiza la pantalla correspondiente
  return children;
};