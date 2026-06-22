// src/pages/login/Login.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import logoTESCH from '../../assets/logo.png'; 

export const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  // Cambia entre 'login' y 'registro'
  const [modo, setModo] = useState('login'); 

  // ESTADOS FORMULARIO
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [nombreRegistro, setNombreRegistro] = useState('');

  // Limpiar campos al cambiar de modo para evitar cruce de datos
  const cambiarModo = (nuevoModo) => {
    setModo(nuevoModo);
    setCorreo('');
    setPassword('');
    setNombreRegistro('');
  };

  const ejecutarLogin = async (e) => {
    e.preventDefault();

    try {
      const respuesta = await fetch('http://localhost:3001/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo, password })
      });

      const datos = await respuesta.json();

      if (respuesta.ok && datos.success) {
        login(datos.user);
        toast.success(`¡Bienvenido al sistema!`);
        
        if (datos.user.rol === 'admin') setTimeout(() => navigate('/admin'), 150);
        else if (datos.user.rol === 'alumno') setTimeout(() => navigate('/alumno'), 150);
        else if (datos.user.rol === 'docente') setTimeout(() => navigate('/docente'), 150);
      } else {
        toast.error(datos.error || 'Credenciales incorrectas.');
      }
    } catch (error) {
      console.error('Error al conectar con el servidor:', error);
      toast.error('No se pudo conectar con el servidor. ¿Olvidaste encender Node.js?');
    }
  };

  const ejecutarRegistroProfe = async (e) => {
    e.preventDefault();

    if (password.length < 5) {
      toast.error('La contraseña debe tener al menos 5 caracteres.');
      return;
    }

    try {
      // CORRECCIÓN: Quitamos el punto y coma que rompía el JSON interno
      const respuesta = await fetch('http://localhost:3001/api/registro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: nombreRegistro,
          correo: correo,
          password: password
        })
      });

      const datos = await respuesta.json();

      if (respuesta.ok && datos.success) {
        toast.success(datos.message || '¡Docente registrado con éxito!');
        cambiarModo('login'); // Regresa limpio al login
      } else {
        toast.error(datos.error || 'Error al registrar al docente.');
      }
    } catch (error) {
      console.error('Error al conectar con el servidor:', error);
      toast.error('Error de conexión al intentar registrar.');
    }
  };

  return (
    <div style={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif', backgroundColor: '#005e30' }}>
      <div style={{ backgroundColor: 'white', padding: '40px 50px', borderRadius: '15px', boxShadow: '0 15px 30px rgba(0,0,0,0.3)', width: '100%', maxWidth: '400px', textAlign: 'center' }}>
        
        {/* LOGO */}
        <div style={{ marginBottom: '25px' }}>
          <img src={logoTESCH} alt="Logo TESCH" style={{ width: '100%', maxWidth: '250px', height: 'auto' }} />
          <p style={{ color: '#666', margin: '5px 0 0 0', fontSize: '13px', fontWeight: 'bold' }}>
            {modo === 'login' ? 'Sistema de Control Escolar' : 'Registro para Personal Docente'}
          </p>
        </div>

        {/* FORMULARIO DE INICIO DE SESIÓN */}
        {modo === 'login' ? (
          <form onSubmit={ejecutarLogin} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <div style={{ textAlign: 'left' }}>
              <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Correo Electrónico / Institucional</label>
              <input type="text" placeholder="usuario@chicoloapan.tecnm.mx" value={correo} onChange={e => setCorreo(e.target.value)} required style={{ width: '100%', padding: '10px', marginTop: '5px', borderRadius: '6px', border: '1px solid #ccc', boxSizing: 'border-box' }} />
            </div>
            <div style={{ textAlign: 'left' }}>
              <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Contraseña o Matrícula</label>
              <input type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required style={{ width: '100%', padding: '10px', marginTop: '5px', borderRadius: '6px', border: '1px solid #ccc', boxSizing: 'border-box' }} />
            </div>
            <button type="submit" style={{ padding: '12px', backgroundColor: '#f1c40f', color: '#1a1a1a', border: 'none', borderRadius: '6px', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer', marginTop: '5px' }}>Ingresar al Sistema</button>
            
            <p style={{ fontSize: '13px', margin: '10px 0 0 0', color: '#666' }}>
              ¿Es tu primera vez como docente? <span onClick={() => cambiarModo('registro')} style={{ color: '#005e30', fontWeight: 'bold', cursor: 'pointer', textDecoration: 'underline' }}>Regístrate aquí</span>
            </p>
          </form>
        ) : (
          /* FORMULARIO DE REGISTRO PARA MAESTROS */
          <form onSubmit={ejecutarRegistroProfe} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <div style={{ textAlign: 'left' }}>
              <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Nombre Completo del Profesor</label>
              <input type="text" placeholder="Ej: Ing. Juan Pérez" value={nombreRegistro} onChange={e => setNombreRegistro(e.target.value)} required style={{ width: '100%', padding: '10px', marginTop: '5px', borderRadius: '6px', border: '1px solid #ccc', boxSizing: 'border-box' }} />
            </div>
            <div style={{ textAlign: 'left' }}>
              <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Correo Electrónico (Personal o Institucional)</label>
              <input type="email" placeholder="ejemplo@correo.com" value={correo} onChange={e => setCorreo(e.target.value)} required style={{ width: '100%', padding: '10px', marginTop: '5px', borderRadius: '6px', border: '1px solid #ccc', boxSizing: 'border-box' }} />
            </div>
            <div style={{ textAlign: 'left' }}>
              <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Crea tu Contraseña</label>
              <input type="password" placeholder="Mínimo 5 caracteres" value={password} onChange={e => setPassword(e.target.value)} required style={{ width: '100%', padding: '10px', marginTop: '5px', borderRadius: '6px', border: '1px solid #ccc', boxSizing: 'border-box' }} />
            </div>
            <button type="submit" style={{ padding: '12px', backgroundColor: '#005e30', color: 'white', border: 'none', borderRadius: '6px', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer', marginTop: '5px' }}>Crear Perfil Docente 👤</button>
            
            <p style={{ fontSize: '13px', margin: '10px 0 0 0', color: '#666' }}>
              ¿Ya tienes cuenta? <span onClick={() => cambiarModo('login')} style={{ color: '#005e30', fontWeight: 'bold', cursor: 'pointer', textDecoration: 'underline' }}>Regresa al Login</span>
            </p>
          </form>
        )}

      </div>
    </div>
  );
};