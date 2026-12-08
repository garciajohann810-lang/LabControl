import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Register from './pages/Register'
import AlumnoDashboard from './pages/AlumnoDashboard'
import DocenteDashboard from './pages/DocenteDashboard'
import EncargadoDashboard from './pages/EncargadoDashboard'
import AdminDashboard from './pages/AdminDashboard'
import NotFound from './pages/NotFound'

function AppRoutes() {
  const { user } = useAuth()

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      
      <Route path="/alumno" element={
        <ProtectedRoute allowedRoles={['ROLE_ALUMNO']}>
          <AlumnoDashboard />
        </ProtectedRoute>
      } />

      <Route path="/docente" element={
        <ProtectedRoute allowedRoles={['ROLE_DOCENTE']}>
          <DocenteDashboard />
        </ProtectedRoute>
      } />

      <Route path="/encargado" element={
        <ProtectedRoute allowedRoles={['ROLE_ENCARGADO', 'ROLE_ADMIN']}>
          <EncargadoDashboard />
        </ProtectedRoute>
      } />

      <Route path="/admin" element={
        <ProtectedRoute allowedRoles={['ROLE_ADMIN']}>
          <AdminDashboard />
        </ProtectedRoute>
      } />

      <Route path="/" element={
        user ? (
          user.role === 'ROLE_ALUMNO' ? <Navigate to="/alumno" replace /> :
          user.role === 'ROLE_DOCENTE' ? <Navigate to="/docente" replace /> :
          user.role === 'ROLE_ENCARGADO' ? <Navigate to="/encargado" replace /> :
          user.role === 'ROLE_ADMIN' ? <Navigate to="/admin" replace /> :
          <Navigate to="/login" replace />
        ) : <Navigate to="/login" replace />
      } />

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}

