// src/pages/alumno/DashboardAlumno.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export const DashboardAlumno = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth(); 

  const [miKardex, setMiKardex] = useState([]);
  const [cargando, setCargando] = useState(true);

  const cargarKardexReal = async () => {
    if (!user?.matricula) return;
    
    try {
      const res = await fetch(`http://localhost:3001/api/calificaciones/alumno/${user.matricula}`);
      if (res.ok) {
        const datos = await res.json();
        setMiKardex(datos);
      } else {
        toast.error("No se pudo sincronizar tu historial académico.");
      }
    } catch (error) {
      console.error(error);
      toast.error("Error de conexión con el servidor de calificaciones.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarKardexReal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div style={{ display: 'flex', height: '100vh', backgroundColor: '#e2e8f0', fontFamily: 'sans-serif' }}>
      
      {/* SIDEBAR DEL ALUMNO - ESTILO VERDE INSTITUCIONAL */}
      <div style={{ width: '260px', backgroundColor: '#005e30', color: 'white', padding: '20px', display: 'flex', flexDirection: 'column' }}>
        <h2>TESCH Portal</h2>
        
        {/* CAJA DE IDENTIDAD DEL ALUMNO ACTUALIZADA */}
        <div style={{ backgroundColor: '#27ae60', padding: '15px', borderRadius: '8px', marginBottom: '15px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
          <p style={{ margin: 0, fontSize: '11px', color: '#f1c40f', fontWeight: 'bold', textTransform: 'uppercase' }}>Estudiante:</p>
          {/* Aquí extraemos el nombre real del alumno desde la base de datos de MySQL */}
          <p style={{ margin: '4px 0 12px 0', fontSize: '15px', fontWeight: 'bold', lineHeight: '1.2' }}>
            {miKardex.length > 0 ? miKardex[0].nombre_alumno : user?.nombre}
          </p>

          <p style={{ margin: 0, fontSize: '11px', color: '#f1c40f', fontWeight: 'bold', textTransform: 'uppercase' }}>Matrícula:</p>
          <p style={{ margin: '4px 0 0 0', fontSize: '18px', fontFamily: 'monospace', fontWeight: 'bold' }}>
            {user?.matricula || '00000000'}
          </p>
        </div>
        
        <p style={{ fontSize: '13px', color: '#f1c40f', fontWeight: 'bold', margin: '0 0 10px 0', textAlign: 'center' }}>Estatus: Alumno Regular</p>
        <hr style={{ border: '1px solid #27ae60', width: '100%', marginBottom: '20px' }} />
        
        <ul style={{ listStyle: 'none', padding: 0, flexGrow: 1 }}>
          <li style={{ padding: '12px', backgroundColor: '#27ae60', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>📜 Mi Kárdex Oficial</li>
        </ul>
        
        <button onClick={handleLogout} style={{ padding: '10px', backgroundColor: 'transparent', color: '#f1c40f', border: '1px solid #f1c40f', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>Cerrar Sesión</button>
      </div>

      {/* ÁREA DE CONTENIDO */}
      <div style={{ flex: 1, padding: '40px', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' }}>
          <div>
            <h1 style={{ margin: 0, color: '#1a1a1a' }}>Kárdex Académico Digital</h1>
            <p style={{ margin: '5px 0 0 0', color: '#666' }}>Consulta tus evaluaciones oficiales registradas en la base de datos.</p>
          </div>
          {miKardex.length > 0 && (
            <div style={{ backgroundColor: 'white', padding: '10px 20px', borderRadius: '8px', borderLeft: '5px solid #005e30', fontWeight: 'bold', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
              Carrera: <span style={{ color: '#005e30' }}>{miKardex[0].carrera}</span>
            </div>
          )}
        </div>

        {/* TABLA DE CALIFICACIONES REALES */}
        <div style={{ backgroundColor: 'white', padding: '25px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
          {cargando ? (
            <p style={{ textAlign: 'center', color: '#666' }}>Sincronizando con el servidor del TESCH...</p>
          ) : miKardex.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px', color: '#999' }}>
              <span style={{ fontSize: '40px' }}>📁</span>
              <p style={{ margin: '10px 0 0 0', fontWeight: 'bold' }}>No se encontraron calificaciones cargadas para tu matrícula.</p>
              <p style={{ margin: '5px 0 0 0', fontSize: '13px' }}>Tus profesores aún no han subido las actas de tus asignaturas a MySQL.</p>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ backgroundColor: '#005e30', color: 'white' }}>
                  <th style={{ padding: '12px' }}>Asignatura / Materia</th>
                  <th style={{ padding: '12px', textAlign: 'center' }}>Grupo</th>
                  <th style={{ padding: '12px' }}>Profesor Docente</th>
                  <th style={{ padding: '12px', textAlign: 'center' }}>Parcial 1</th>
                  <th style={{ padding: '12px', textAlign: 'center' }}>Parcial 2</th>
                  <th style={{ padding: '12px', textAlign: 'center' }}>Parcial 3</th>
                  <th style={{ padding: '12px', textAlign: 'center' }}>Promedio Final</th>
                  <th style={{ padding: '12px' }}>Dictamen</th>
                </tr>
              </thead>
              <tbody>
                {miKardex.map((item) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid #eee', backgroundColor: item.modificado_admin ? '#f0fdf4' : 'transparent' }}>
                    <td style={{ padding: '12px', fontWeight: 'bold', color: '#1a1a1a' }}>
                      {item.materia}
                      {item.modificado_admin && <span style={{ display: 'block', fontSize: '9px', color: '#27ae60', fontWeight: 'bold', marginTop: '4px' }}>⚠️ RECTIFICADO POR ADMIN</span>}
                    </td>
                    <td style={{ padding: '12px', textAlign: 'center', color: '#666', fontWeight: 'bold' }}>{item.grupo}</td>
                    <td style={{ padding: '12px', color: '#475569', fontSize: '14px' }}>{item.docente}</td>
                    <td style={{ padding: '12px', textAlign: 'center', fontWeight: 'bold' }}>{item.p1 !== null ? item.p1 : '-'}</td>
                    <td style={{ padding: '12px', textAlign: 'center', fontWeight: 'bold' }}>{item.p2 !== null ? item.p2 : '-'}</td>
                    <td style={{ padding: '12px', textAlign: 'center', fontWeight: 'bold' }}>{item.p3 !== null ? item.p3 : '-'}</td>
                    <td style={{ padding: '12px', textAlign: 'center', fontWeight: 'bold', fontSize: '15px', color: item.promedio_final < 70 ? '#e74c3c' : '#27ae60' }}>{item.promedio_final}</td>
                    <td style={{ padding: '12px' }}>
                      <span style={{ backgroundColor: item.promedio_final < 70 ? '#e74c3c' : '#27ae60', color: 'white', padding: '4px 8px', borderRadius: '10px', fontSize: '12px', fontWeight: 'bold' }}>
                        {item.estatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

      </div>
    </div>
  );
};