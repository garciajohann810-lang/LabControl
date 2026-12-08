import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Register from './pages/Register'
import AlumnoDashboard from './pages/AlumnoDashboard'
import DocenteDashboard from './pages/DocenteDashboard'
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

      <Route path="/" element={
        user ? (
          user.role === 'ROLE_ALUMNO' ? <Navigate to="/alumno" replace /> :
          user.role === 'ROLE_DOCENTE' ? <Navigate to="/docente" replace /> :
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
