// src/context/AuthContext.jsx
import React, { createContext, useContext, useState } from 'react';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const sesionGuardada = localStorage.getItem('sesion_usuario');
    return sesionGuardada ? JSON.parse(sesionGuardada) : null;
  });

  const login = (userData) => {
    setUser(userData);
    localStorage.setItem('sesion_usuario', JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('sesion_usuario');
  };

  // NUEVA FUNCIÓN: Guarda un nuevo maestro en la lista local de profesores
  const registrarProfesorCentral = (nuevoProfe) => {
    let profesores = JSON.parse(localStorage.getItem('bd_profesores_registrados')) || [];
    
    // Verificamos si el correo ya existe
    const existe = profesores.some(p => p.correo === nuevoProfe.correo);
    if (existe) return false;

    profesores.push(nuevoProfe);
    localStorage.setItem('bd_profesores_registrados', JSON.stringify(profesores));
    return true;
  };

  const guardarCalificacionesCentral = (carrera, materia, group, parcial, listaAlumnos, docente) => {
    let bd = JSON.parse(localStorage.getItem('bd_academica_global')) || [];

    listaAlumnos.forEach(alumnoNuevo => {
      let registroIndex = bd.findIndex(r => r.matricula === alumnoNuevo.matricula && r.materia === materia && r.grupo === group);
      const calificacionNota = Number(alumnoNuevo.promedio) || 0;

      if (registroIndex !== -1) {
        if (parcial === "P1") bd[registroIndex].p1 = calificacionNota;
        if (parcial === "P2") bd[registroIndex].p2 = calificacionNota;
        if (parcial === "P3") bd[registroIndex].p3 = calificacionNota;

        const p1 = bd[registroIndex].p1 || 0;
        const p2 = bd[registroIndex].p2 || 0;
        const p3 = bd[registroIndex].p3 || 0;
        
        let conteoParciales = 0;
        if (bd[registroIndex].p1 !== undefined) conteoParciales++;
        if (bd[registroIndex].p2 !== undefined) conteoParciales++;
        if (bd[registroIndex].p3 !== undefined) conteoParciales++;

        const promedioFinal = conteoParciales > 0 ? ((p1 + p2 + p3) / conteoParciales).toFixed(1) : calificacionNota;
        bd[registroIndex].promedioFinal = Number(promedioFinal);
        bd[registroIndex].estatus = Number(promedioFinal) < 70 ? "2DA OPORTUNIDAD" : "APROBADO";
      } else {
        bd.push({
          matricula: alumnoNuevo.matricula,
          nombre: alumnoNuevo.nombre,
          carrera,
          materia,
          grupo: group,
          docente, 
          usuarioCreador: docente, 
          p1: parcial === "P1" ? calificacionNota : undefined,
          p2: parcial === "P2" ? calificacionNota : undefined,
          p3: parcial === "P3" ? calificacionNota : undefined,
          promedioFinal: calificacionNota,
          estatus: calificacionNota < 70 ? "2DA OPORTUNIDAD" : "APROBADO",
          modificadoAdmin: false
        });
      }
    });

    localStorage.setItem('bd_academica_global', JSON.stringify(bd));
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, registrarProfesorCentral, guardarCalificacionesCentral }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);