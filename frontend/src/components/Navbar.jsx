import React from 'react'
import { useAuth } from '../context/AuthContext'

export default function Navbar({ roleTitle }) {
  const { user, logout } = useAuth()

  return (
    <nav className="bg-blue-600 text-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center space-x-3">
            <span className="font-bold text-xl">LabControl</span>
            <span className="bg-blue-700 px-3 py-1 rounded-full text-xs uppercase tracking-wider">{roleTitle}</span>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-sm font-medium">{user?.name}</span>
            <button
              onClick={logout}
              className="bg-red-500 hover:bg-red-600 px-3 py-2 rounded-md text-sm font-medium transition-colors"
            >
              Cerrar Sesión
            </button>
          </div>
        </div>
      </div>
    </nav>
  )
}
