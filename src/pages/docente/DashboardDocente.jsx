// src/pages/docente/DashboardDocente.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

export const DashboardDocente = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  

  const [vistaActiva, setVistaActiva] = useState('cargar'); 
  const [archivo, setArchivo] = useState(null);
  const [alumnosProcesados, setAlumnosProcesados] = useState([]);
  const [carrera, setCarrera] = useState('Ingeniería en Sistemas Computacionales');
  const [materia, setMateria] = useState('Lenguajes de Interfaz');
  const [grupo, setGrupo] = useState('4601');
  const [parcial, setParcial] = useState('P1'); 
  
  const [historialDocente, setHistorialDocente] = useState([]);
  const [historialCompleto, setHistorialCompleto] = useState([]);
  const [filtroCarrera, setFiltroCarrera] = useState('Todas');
  const [materiasExpandidas, setMateriasExpandidas] = useState({});
  const [modalEliminar, setModalEliminar] = useState({ visible: false, materia: '', grupo: '' });

  // 1. OBTENER DATOS DE MySQL
  const fetchHistorial = async () => {
    if (!user?.nombre) return;
    try {
      const res = await fetch(`http://localhost:3001/api/calificaciones/docente/${encodeURIComponent(user.nombre)}`);
      if (res.ok) {
        const data = await res.json();
        setHistorialCompleto(data);
        
        // Filtramos para la vista previa actual
        const filtrado = data.filter(r => r.materia === materia && r.grupo === grupo);
        setHistorialDocente(filtrado);
      }
    } catch (error) {
      console.error("Error conectando con la base de datos:", error);
    }
  };

  useEffect(() => {
    fetchHistorial();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [materia, grupo, user]);

  const handleLogout = () => { logout(); navigate('/login'); };

  const handleFileChange = (e) => {
    if (e.target.files[0]) setArchivo(e.target.files[0]);
  };

  const procesarExcel = () => {
    if (!archivo) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const data = e.target.result;
      const workbook = XLSX.read(data, { type: 'array' });
      let listaAlumnos = [];

      for (let i = 0; i < workbook.SheetNames.length; i++) {
        const hoja = workbook.Sheets[workbook.SheetNames[i]];
        const filas = XLSX.utils.sheet_to_json(hoja, { header: 1 });
        let cols = { matricula: -1, nombre: -1, final: -1 };

        filas.forEach(fila => {
          fila.forEach((celda, idx) => {
            if (!celda) return;
            const txt = String(celda).toUpperCase().replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();
            if (txt.includes("MATRICULA") || txt.includes("MATRÍCULA")) cols.matricula = idx;
            if (txt.includes("NOMBRE DEL ESTUDIANTE") || txt === "NOMBRE") cols.nombre = idx;
            if (txt.includes("CALIFICACIÓN FINAL") || txt === "CALIFICACION FINAL") cols.final = idx;
          });
        });

        if (cols.matricula !== -1 && cols.nombre !== -1) {
          filas.forEach(fila => {
            const m = String(fila[cols.matricula] || '').trim();
            if (m.length >= 7 && /[0-9]{6}/.test(m)) {
              const name = String(fila[cols.nombre] || '').trim();
              let celdaFinal = cols.final !== -1 ? fila[cols.final] : fila[24];
              let nota = celdaFinal === "NA" ? 0 : (Number(celdaFinal) || 0);
              if (name) listaAlumnos.push({ matricula: m, nombre: name, promedio: nota });
            }
          });
        }
        if (listaAlumnos.length > 0) break;
      }

      if (listaAlumnos.length === 0) {
        toast.error("Formato no válido. Asegúrate de incluir Matrícula y Nombre.");
        return;
      }

      setAlumnosProcesados(listaAlumnos);
      toast.success("Excel analizado correctamente.");
    };
    reader.readAsArrayBuffer(archivo);
  };

  // 2. ENVIAR DATOS A MySQL
  const enviarAlSistemaCentral = async () => {
    if (alumnosProcesados.length === 0) return;
    
    try {
      const res = await fetch('http://localhost:3001/api/calificaciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          carrera,
          materia,
          grupo,
          parcial,
          listaAlumnos: alumnosProcesados,
          docente: user?.nombre
        })
      });

      const data = await res.json();

      if (res.ok && data.success) {
        toast.success(data.message || `Parcial ${parcial} guardado en la base de datos.`);
        setAlumnosProcesados([]);
        setArchivo(null);
        fetchHistorial(); // Recargar los datos desde MySQL
      } else {
        toast.error(data.error || 'Error al guardar en el servidor.');
      }
    } catch (error) {
      toast.error('Error de conexión con el servidor MySQL.');
    }
  };

  // 3. ELIMINAR DATOS DE MySQL
  // Función que abre el pequeño modal personalizado
  const confirmarEliminacion = (materiaBorrar, grupoBorrar) => {
    setModalEliminar({ visible: true, materia: materiaBorrar, grupo: grupoBorrar });
  };

  // Función que ejecuta el borrado en MySQL (se llama desde el modal)
  const ejecutarEliminacion = async () => {
    const { materia: materiaBorrar, grupo: grupoBorrar } = modalEliminar;
    
    try {
      const res = await fetch('http://localhost:3001/api/calificaciones', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          materia: materiaBorrar,
          grupo: grupoBorrar,
          docente: user?.nombre
        })
      });

      const data = await res.json();
      
      if (res.ok && data.success) {
        toast.success('Archivo eliminado correctamente de MySQL.');
        setModalEliminar({ visible: false, materia: '', grupo: '' }); // Cerramos el modal
        fetchHistorial(); // Recargar historial
      } else {
        toast.error(data.error || 'Error al eliminar el archivo.');
      }
    } catch (error) {
      toast.error('Error de conexión con el servidor.');
    }
  };
 

  const toggleMateria = (llaveMateria) => {
    setMateriasExpandidas(prev => ({ ...prev, [llaveMateria]: !prev[llaveMateria] }));
  };

  const historialFiltrado = filtroCarrera === 'Todas' 
    ? historialCompleto 
    : historialCompleto.filter(item => item.carrera === filtroCarrera);

  const historialAgrupado = historialFiltrado.reduce((acc, item) => {
    const llave = `${item.materia} (Grupo: ${item.grupo})`;
    if (!acc[llave]) {
      acc[llave] = { carrera: item.carrera, materia: item.materia, grupo: item.grupo, alumnos: [] };
    }
    acc[llave].alumnos.push(item);
    return acc;
  }, {});

  return (
    <div style={{ display: 'flex', height: '100vh', backgroundColor: '#e2e8f0', fontFamily: 'sans-serif' }}>
      
      {/* MENÚ LATERAL */}
      <div style={{ width: '260px', backgroundColor: '#005e30', color: 'white', padding: '20px', display: 'flex', flexDirection: 'column' }}>
        <h2>TESCH Docentes</h2>
        <p style={{ fontSize: '14px', color: '#f1c40f' }}>Profesor(a): {user?.nombre}</p>
        <hr style={{ border: '1px solid #27ae60', width: '100%' }} />
        <ul style={{ listStyle: 'none', padding: 0, flexGrow: 1, marginTop: '20px' }}>
          <li onClick={() => setVistaActiva('cargar')} style={{ padding: '12px', backgroundColor: vistaActiva === 'cargar' ? '#27ae60' : 'transparent', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', marginBottom: '10px', transition: '0.3s' }}>📤 Cargar y Evaluar</li>
          <li onClick={() => setVistaActiva('historial')} style={{ padding: '12px', backgroundColor: vistaActiva === 'historial' ? '#27ae60' : 'transparent', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', transition: '0.3s' }}>📁 Mis Archivos Subidos</li>
        </ul>
        <button onClick={handleLogout} style={{ padding: '10px', backgroundColor: 'transparent', color: '#f1c40f', border: '1px solid #f1c40f', borderRadius: '5px', cursor: 'pointer' }}>Cerrar Sesión</button>
      </div>

      {/* ÁREA DE TRABAJO PRINCIPAL */}
      <div style={{ flex: 1, padding: '40px', overflowY: 'auto' }}>
        
        {vistaActiva === 'cargar' && (
          <>
            <h1 style={{ marginTop: 0 }}>Gestión de Asignaturas Múltiples</h1>
            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', marginBottom: '20px', display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
              
              <div style={{ width: '100%', marginBottom: '5px' }}>
                <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#005e30' }}>👨‍🏫 Docente Activo:</label>
                <div style={{ width: '100%', padding: '10px', marginTop: '5px', borderRadius: '6px', backgroundColor: '#e2e8f0', border: '1px solid #cbd5e1', fontSize: '15px', fontWeight: 'bold', color: '#334155', boxSizing: 'border-box' }}>
                  {user?.nombre}
                </div>
              </div>

              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Carrera Destino</label>
                <select value={carrera} onChange={e => setCarrera(e.target.value)} style={{ width: '100%', padding: '8px', marginTop: '5px' }}>
                  <option value="Ingeniería en Sistemas Computacionales">Ingeniería en Sistemas Computacionales</option>
                  <option value="Ingeniería en Gestión Empresarial">Ingeniería en Gestión Empresarial</option>
                  <option value="Ingeniería en Energías Renovables">Ingeniería en Energías Renovables</option>
                  <option value="Ingeniería en Desarrollo Comunitario">Ingeniería en Desarrollo Comunitario</option>
                  <option value="Ingeniería en Semiconductores">Ingeniería en Semiconductores</option>
                </select>
              </div>
              <div><label style={{ fontSize: '12px', fontWeight: 'bold' }}>Materia</label><input type="text" value={materia} onChange={e => setMateria(e.target.value)} style={{ display: 'block', padding: '8px', marginTop: '5px' }} /></div>
              <div><label style={{ fontSize: '12px', fontWeight: 'bold' }}>Grupo</label><input type="text" value={grupo} onChange={e => setGrupo(e.target.value)} style={{ display: 'block', padding: '8px', marginTop: '5px', width: '90px' }} /></div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Evaluación</label>
                <select value={parcial} onChange={e => setParcial(e.target.value)} style={{ display: 'block', padding: '8px', marginTop: '5px' }}>
                  <option value="P1">Parcial 1</option><option value="P2">Parcial 2</option><option value="P3">Parcial 3</option>
                </select>
              </div>
            </div>

            <div style={{ backgroundColor: 'white', padding: '30px', borderRadius: '12px', textAlign: 'center', border: '2px dashed #005e30' }}>
              <input type="file" id="xlInput" accept=".xlsx, .xls" style={{ display: 'none' }} onChange={handleFileChange} />
              <label htmlFor="xlInput" style={{ backgroundColor: '#f1c40f', padding: '10px 20px', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer' }}>{archivo ? "Cambiar Archivo" : "Seleccionar Excel de Evaluación"}</label>
              {archivo && (
                <div style={{ marginTop: '15px' }}><p style={{ color: '#005e30' }}>{archivo.name}</p><button onClick={procesarExcel} style={{ padding: '8px 20px', backgroundColor: '#005e30', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>Analizar Datos ⚡</button></div>
              )}
            </div>

            {alumnosProcesados.length > 0 && (
              <div style={{ marginTop: '20px', textAlign: 'right' }}><button onClick={enviarAlSistemaCentral} style={{ padding: '12px 25px', backgroundColor: '#27ae60', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>Confirmar y Subir Parcial {parcial} 💾</button></div>
            )}

            {historialDocente.length > 0 && (
              <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', marginTop: '30px' }}>
                <h3>Vista Previa en MySQL: {materia} ({grupo})</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead><tr style={{ backgroundColor: '#005e30', color: 'white', textAlign: 'left' }}><th style={{ padding: '10px' }}>Matrícula</th><th style={{ padding: '10px' }}>Nombre</th><th style={{ padding: '10px', textAlign: 'center' }}>Final</th><th style={{ padding: '10px' }}>Dictamen</th></tr></thead>
                  <tbody>
                    {historialDocente.map((reg, index) => (
                      <tr key={index} style={{ borderBottom: '1px solid #eee' }}>
                        <td style={{ padding: '10px' }}>{reg.matricula}</td><td style={{ padding: '10px', fontWeight: 'bold' }}>{reg.nombre_alumno}</td><td style={{ padding: '10px', textAlign: 'center', fontWeight: 'bold' }}>{reg.promedio_final}</td>
                        <td style={{ padding: '10px' }}><span style={{ backgroundColor: reg.promedio_final < 70 ? '#e74c3c' : '#27ae60', color: 'white', padding: '4px 8px', borderRadius: '10px', fontSize: '12px' }}>{reg.estatus}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {vistaActiva === 'historial' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div><h1 style={{ marginTop: 0, marginBottom: '5px', color: '#1a1a1a' }}>Mis Archivos en la Base de Datos</h1><p style={{ margin: 0, color: '#666' }}>Despliega cada materia para ver las listas de alumnos.</p></div>
              <div>
                <label style={{ marginRight: '10px', fontWeight: 'bold', color: '#005e30' }}>Filtrar por Carrera:</label>
                <select value={filtroCarrera} onChange={(e) => setFiltroCarrera(e.target.value)} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #ccc' }}>
                  <option value="Todas">Mostrar Todas las Carreras</option><option value="Ingeniería en Sistemas Computacionales">Ingeniería en Sistemas Computacionales</option><option value="Ingeniería en Gestión Empresarial">Ingeniería en Gestión Empresarial</option><option value="Ingeniería en Energías Renovables">Ingeniería en Energías Renovables</option><option value="Ingeniería en Desarrollo Comunitario">Ingeniería en Desarrollo Comunitario</option><option value="Ingeniería en Semiconductores">Ingeniería en Semiconductores</option>
                </select>
              </div>
            </div>

            {Object.keys(historialAgrupado).length === 0 ? (
              <div style={{ backgroundColor: 'white', padding: '40px', borderRadius: '12px', textAlign: 'center', color: '#999' }}>No hay calificaciones registradas en MySQL para tu usuario todavía.</div>
            ) : (
              Object.entries(historialAgrupado).map(([llave, datos]) => (
                <div key={llave} style={{ backgroundColor: 'white', borderRadius: '12px', marginBottom: '15px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                  
                  <div style={{ backgroundColor: '#f8fafc', padding: '15px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderLeft: '5px solid #005e30' }}>
                    <div onClick={() => toggleMateria(llave)} style={{ flex: 1, cursor: 'pointer' }}>
                      <h3 style={{ margin: 0, color: '#1a1a1a' }}>📚 {llave}</h3>
                      <p style={{ margin: '5px 0 0 0', fontSize: '13px', color: '#64748b' }}>{datos.carrera} • {datos.alumnos.length} alumnos</p>
                    </div>
                    
                    <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                      <button 
                      onClick={(e) => { e.stopPropagation(); confirmarEliminacion(datos.materia, datos.grupo); }}
                      style={{ padding: '8px 12px', backgroundColor: '#e74c3c', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}
                      >
                     🗑️ Eliminar Archivo
                      </button>
                      <div onClick={() => toggleMateria(llave)} style={{ fontSize: '20px', color: '#005e30', cursor: 'pointer' }}>{materiasExpandidas[llave] ? '▲' : '▼'}</div>
                    </div>
                  </div>

                  {materiasExpandidas[llave] && (
                    <div style={{ padding: '20px', borderTop: '1px solid #eee' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead><tr style={{ backgroundColor: '#005e30', color: 'white' }}><th style={{ padding: '10px' }}>Matrícula</th><th style={{ padding: '10px' }}>Nombre del Alumno</th><th style={{ padding: '10px', textAlign: 'center' }}>P1</th><th style={{ padding: '10px', textAlign: 'center' }}>P2</th><th style={{ padding: '10px', textAlign: 'center' }}>P3</th><th style={{ padding: '10px', textAlign: 'center' }}>Final</th></tr></thead>
                        <tbody>
                          {datos.alumnos.map((alumno, idx) => (
                            <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                              <td style={{ padding: '10px', color: '#475569' }}>{alumno.matricula}</td><td style={{ padding: '10px', fontWeight: 'bold' }}>{alumno.nombre_alumno}</td>
                              <td style={{ padding: '10px', textAlign: 'center' }}>{alumno.p1 !== null ? alumno.p1 : '-'}</td><td style={{ padding: '10px', textAlign: 'center' }}>{alumno.p2 !== null ? alumno.p2 : '-'}</td><td style={{ padding: '10px', textAlign: 'center' }}>{alumno.p3 !== null ? alumno.p3 : '-'}</td>
                              <td style={{ padding: '10px', textAlign: 'center', fontWeight: 'bold', color: alumno.promedio_final < 70 ? '#e74c3c' : '#27ae60' }}>{alumno.promedio_final}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ))
            )}
          </>
        )}
     {/* MODAL PEQUEÑO DE CONFIRMACIÓN DE ELIMINACIÓN */}
        {modalEliminar.visible && (
          <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
            <div style={{ backgroundColor: 'white', padding: '25px', borderRadius: '12px', width: '100%', maxWidth: '320px', textAlign: 'center', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}>
              
              <div style={{ fontSize: '30px', marginBottom: '10px' }}>⚠️</div>
              <h3 style={{ margin: '0 0 10px 0', color: '#1a1a1a', fontSize: '18px' }}>Confirmar Acción</h3>
              
              <p style={{ fontSize: '14px', color: '#666', margin: '0 0 25px 0', lineHeight: '1.4' }}>
                ¿Borrar las calificaciones de <strong>{modalEliminar.materia}</strong> (Grupo {modalEliminar.grupo})?<br/>
                <span style={{ fontSize: '12px', color: '#e74c3c' }}>Esta acción no se puede deshacer.</span>
              </p>
              
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                <button 
                  onClick={() => setModalEliminar({ visible: false, materia: '', grupo: '' })} 
                  style={{ flex: 1, padding: '10px', backgroundColor: '#e2e8f0', color: '#333', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}>
                  Cancelar
                </button>
                <button 
                  onClick={ejecutarEliminacion} 
                  style={{ flex: 1, padding: '10px', backgroundColor: '#e74c3c', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}>
                  Sí, Eliminar
                </button>
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
};
