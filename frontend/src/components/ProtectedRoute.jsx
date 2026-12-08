import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, token } = useAuth()

  if (!token || !user) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-screen bg-gray-100 flex flex-col justify-center items-center px-4">
        <div className="max-w-md w-full bg-white shadow-md rounded-lg p-8 text-center">
          <div className="text-red-500 text-5xl mb-4 font-bold">403</div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Acceso Denegado</h1>
          <p className="text-gray-600 mb-6">No tienes permisos para acceder a esta sección.</p>
          <button
            onClick={() => {
              if (user.role === 'ROLE_ALUMNO') window.location.href = '/alumno'
              else if (user.role === 'ROLE_DOCENTE') window.location.href = '/docente'
              else window.location.href = '/login'
            }}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md transition-colors"
          >
            Volver a mi panel
          </button>
        </div>
      </div>
    )
  }

  return children
}
