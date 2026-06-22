// src/pages/admin/DashboardAdmin.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

export const DashboardAdmin = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [calificaciones, setCalificaciones] = useState([]);
  const [carreraFiltro, setCarreraFiltro] = useState('Todas');
  const [busqueda, setBusqueda] = useState('');
  
  // ESTADO RECUPERADO: Para controlar qué materias están expandidas o contraídas
  const [materiasExpandidas, setMateriasExpandidas] = useState({});

  // Estados para el Modal de Edición/Rectificación
  const [alumnoEditar, setAlumnoEditar] = useState(null);
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [p3, setP3] = useState('');

  // 1. OBTENER TODAS LAS CALIFICACIONES DESDE MySQL
  const cargarCalificacionesGlobales = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/calificaciones/admin');
      if (res.ok) {
        const datos = await res.json();
        setCalificaciones(datos);
      } else {
        toast.error("No se pudieron cargar los datos del servidor.");
      }
    } catch (error) {
      console.error(error);
      toast.error("Error de conexión con el servidor backend.");
    }
  };

  useEffect(() => {
    cargarCalificacionesGlobales();
  }, []);

  const handleLogout = () => { logout(); navigate('/login'); };

  const abrirModalEdicion = (alumno) => {
    setAlumnoEditar(alumno);
    setP1(alumno.p1 !== null ? alumno.p1 : '');
    setP2(alumno.p2 !== null ? alumno.p2 : '');
    setP3(alumno.p3 !== null ? alumno.p3 : '');
  };

  // 2. ENVIAR LA RECTIFICACIÓN A MySQL VIA PUT
  const guardarEdicionAdmin = async (e) => {
    e.preventDefault();
    if (!alumnoEditar) return;

    try {
      const res = await fetch(`http://localhost:3001/api/calificaciones/admin/editar/${alumnoEditar.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ p1, p2, p3 })
      });

      const datos = await res.json();

      if (res.ok && datos.success) {
        toast.success(datos.message || 'Calificación rectificada con éxito.');
        setAlumnoEditar(null);
        cargarCalificacionesGlobales(); // Recargar la tabla completa
      } else {
        toast.error(datos.error || 'Error al actualizar.');
      }
    } catch (error) {
      toast.error('Error de conexión con el servidor.');
    }
  };

  // Filtros en tiempo real (Frontend)
  const datosFiltrados = calificaciones.filter(item => {
    const cumpleCarrera = carreraFiltro === 'Todas' || item.carrera === carreraFiltro;
    const cumpleBusqueda = 
      item.matricula.toLowerCase().includes(busqueda.toLowerCase()) ||
      item.nombre_alumno.toLowerCase().includes(busqueda.toLowerCase()) ||
      item.materia.toLowerCase().includes(busqueda.toLowerCase()) ||
      item.docente.toLowerCase().includes(busqueda.toLowerCase());
    return cumpleCarrera && cumpleBusqueda;
  });

  // LÓGICA RECUPERADA: Agrupamos los datos filtrados para armar los acordeones
  const historialAgrupado = datosFiltrados.reduce((acc, item) => {
    // Creamos una llave única por cada grupo de cada maestro
    const llave = `${item.materia} - ${item.grupo} - ${item.docente}`;
    if (!acc[llave]) {
      acc[llave] = { 
        carrera: item.carrera, 
        materia: item.materia, 
        grupo: item.grupo, 
        docente: item.docente,
        alumnos: [] 
      };
    }
    acc[llave].alumnos.push(item);
    return acc;
  }, {});

  // LÓGICA RECUPERADA: Función para expandir/contraer
  const toggleMateria = (llaveMateria) => {
    setMateriasExpandidas(prev => ({ ...prev, [llaveMateria]: !prev[llaveMateria] }));
  };

  return (
    <div style={{ display: 'flex', height: '100vh', backgroundColor: '#e2e8f0', fontFamily: 'sans-serif' }}>
      
      {/* SIDEBAR DEL ADMIN - ESTILO INSTITUCIONAL */}
      <div style={{ width: '260px', backgroundColor: '#005e30', color: 'white', padding: '20px', display: 'flex', flexDirection: 'column' }}>
        <h2>TESCH Admin</h2>
        <p style={{ fontSize: '14px', color: '#f1c40f' }}>Rol: Administrador Central</p>
        <hr style={{ border: '1px solid #27ae60', width: '100%' }} />
        <ul style={{ listStyle: 'none', padding: 0, flexGrow: 1, marginTop: '20px' }}>
          <li style={{ padding: '12px', backgroundColor: '#27ae60', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', marginBottom: '10px' }}>📊 Acta Global (MySQL)</li>
        </ul>
        <button onClick={handleLogout} style={{ padding: '10px', backgroundColor: 'transparent', color: '#f1c40f', border: '1px solid #f1c40f', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>Cerrar Sesión</button>
      </div>

      {/* CONTENIDO PRINCIPAL */}
      <div style={{ flex: 1, padding: '40px', overflowY: 'auto' }}>
        <h1 style={{ marginTop: 0, color: '#1a1a1a' }}>Panel de Supervisión Académica</h1>
        
        {/* BARRA DE FILTROS */}
        <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', marginBottom: '25px', display: 'flex', gap: '15px', alignItems: 'center' }}>
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#005e30' }}>Buscador Global (Matrícula, Alumno, Materia, Docente)</label>
            <input type="text" placeholder="Ej: 23040050 o Estudiante..." value={busqueda} onChange={e => setBusqueda(e.target.value)} style={{ width: '100%', padding: '10px', marginTop: '5px', borderRadius: '6px', border: '1px solid #ccc', boxSizing: 'border-box' }} />
          </div>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#005e30' }}>Filtrar por Carrera</label>
            <select value={carreraFiltro} onChange={e => setCarreraFiltro(e.target.value)} style={{ display: 'block', padding: '10px', marginTop: '5px', borderRadius: '6px', border: '1px solid #ccc' }}>
              <option value="Todas">Todas las Carreras</option>
              <option value="Ingeniería en Sistemas Computacionales">Ingeniería en Sistemas Computacionales</option>
              <option value="Ingeniería en Gestión Empresarial">Ingeniería en Gestión Empresarial</option>
              <option value="Ingeniería en Energías Renovables">Ingeniería en Energías Renovables</option>
              <option value="Ingeniería en Desarrollo Comunitario">Ingeniería en Desarrollo Comunitario</option>
              <option value="Ingeniería en Semiconductores">Ingeniería en Semiconductores</option>
            </select>
          </div>
        </div>

        {/* CONTENEDOR DE ACORDEONES (LISTAS AGRUPADAS) */}
        <div>
          <h3 style={{ margin: '0 0 15px 0', color: '#1a1a1a' }}>Actas Generadas ({Object.keys(historialAgrupado).length} grupos activos)</h3>
          
          {Object.keys(historialAgrupado).length === 0 ? (
            <div style={{ backgroundColor: 'white', padding: '40px', borderRadius: '12px', textAlign: 'center', color: '#999' }}>No hay registros en la base de datos que coincidan con tu búsqueda.</div>
          ) : (
            Object.entries(historialAgrupado).map(([llave, datos]) => (
              <div key={llave} style={{ backgroundColor: 'white', borderRadius: '12px', marginBottom: '15px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                
                {/* CABECERA DEL ACORDEÓN (Clickeable) */}
                <div onClick={() => toggleMateria(llave)} style={{ backgroundColor: '#f8fafc', padding: '15px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderLeft: '5px solid #f1c40f', cursor: 'pointer' }}>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ margin: 0, color: '#005e30' }}>📚 {datos.materia} (Grupo: {datos.grupo})</h3>
                    <p style={{ margin: '5px 0 0 0', fontSize: '13px', color: '#666', fontWeight: 'bold' }}>👨‍🏫 Docente: {datos.docente} <span style={{ fontWeight: 'normal' }}>| 🎓 {datos.carrera} | 👥 {datos.alumnos.length} alumnos evaluados</span></p>
                  </div>
                  
                  <div style={{ fontSize: '20px', color: '#005e30' }}>
                    {materiasExpandidas[llave] ? '▲' : '▼'}
                  </div>
                </div>

                {/* CONTENIDO DESPLEGABLE (La tabla de alumnos) */}
                {materiasExpandidas[llave] && (
                  <div style={{ padding: '20px', borderTop: '1px solid #eee', overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#005e30', color: 'white' }}>
                          <th style={{ padding: '10px' }}>Matrícula</th>
                          <th style={{ padding: '10px' }}>Nombre del Estudiante</th>
                          <th style={{ padding: '10px', textAlign: 'center' }}>P1</th>
                          <th style={{ padding: '10px', textAlign: 'center' }}>P2</th>
                          <th style={{ padding: '10px', textAlign: 'center' }}>P3</th>
                          <th style={{ padding: '10px', textAlign: 'center' }}>Final</th>
                          <th style={{ padding: '10px' }}>Estatus</th>
                          <th style={{ padding: '10px', textAlign: 'center' }}>Acción</th>
                        </tr>
                      </thead>
                      <tbody>
                        {datos.alumnos.map((item) => (
                          <tr key={item.id} style={{ borderBottom: '1px solid #eee', backgroundColor: item.modificado_admin ? '#f0fdf4' : 'transparent' }}>
                            <td style={{ padding: '10px', color: '#666', fontFamily: 'monospace' }}>{item.matricula}</td>
                            <td style={{ padding: '10px', fontWeight: 'bold' }}>{item.nombre_alumno}</td>
                            <td style={{ padding: '10px', textAlign: 'center' }}>{item.p1 !== null ? item.p1 : '-'}</td>
                            <td style={{ padding: '10px', textAlign: 'center' }}>{item.p2 !== null ? item.p2 : '-'}</td>
                            <td style={{ padding: '10px', textAlign: 'center' }}>{item.p3 !== null ? item.p3 : '-'}</td>
                            <td style={{ padding: '10px', textAlign: 'center', fontWeight: 'bold' }}>{item.promedio_final}</td>
                            <td style={{ padding: '10px' }}>
                              <span style={{ backgroundColor: item.promedio_final < 70 ? '#e74c3c' : '#27ae60', color: 'white', padding: '4px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: 'bold' }}>
                                {item.estatus}
                              </span>
                              {item.modificado_admin && <div style={{ fontSize: '9px', color: '#27ae60', fontWeight: 'bold', marginTop: '3px' }}>⚠️ RECTIFICADO</div>}
                            </td>
                            <td style={{ padding: '10px', textAlign: 'center' }}>
                              <button onClick={() => abrirModalEdicion(item)} style={{ padding: '6px 10px', backgroundColor: '#f1c40f', color: '#1a1a1a', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>✏️ Editar</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* MODAL PARA RECTIFICAR CALIFICACIONES */}
        {alumnoEditar && (
          <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ backgroundColor: 'white', padding: '30px', borderRadius: '12px', width: '100%', maxWidth: '400px', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}>
              <h3 style={{ marginTop: 0 }}>Rectificar Calificaciones</h3>
              <p style={{ fontSize: '14px', margin: '5px 0' }}><strong>Alumno:</strong> {alumnoEditar.nombre_alumno}</p>
              <p style={{ fontSize: '13px', color: '#666', margin: '5px 0 20px 0' }}><strong>Materia:</strong> {alumnoEditar.materia}</p>
              
              <form onSubmit={guardarEdicionAdmin} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Parcial 1</label>
                    <input type="number" step="0.1" min="0" max="100" value={p1} onChange={e => setP1(e.target.value)} style={{ width: '100%', padding: '8px', marginTop: '5px', boxSizing: 'border-box' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Parcial 2</label>
                    <input type="number" step="0.1" min="0" max="100" value={p2} onChange={e => setP2(e.target.value)} style={{ width: '100%', padding: '8px', marginTop: '5px', boxSizing: 'border-box' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Parcial 3</label>
                    <input type="number" step="0.1" min="0" max="100" value={p3} onChange={e => setP3(e.target.value)} style={{ width: '100%', padding: '8px', marginTop: '5px', boxSizing: 'border-box' }} />
                  </div>
                </div>
                
                <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                  <button type="button" onClick={() => setAlumnoEditar(null)} style={{ flex: 1, padding: '10px', backgroundColor: '#e2e8f0', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>Cancelar</button>
                  <button type="submit" style={{ flex: 1, padding: '10px', backgroundColor: '#005e30', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>Guardar Cambios</button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};