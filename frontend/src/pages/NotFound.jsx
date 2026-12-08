import React from 'react'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gray-100 flex flex-col justify-center items-center px-4">
      <div className="max-w-md w-full bg-white shadow-md rounded-lg p-8 text-center">
        <div className="text-blue-500 text-5xl mb-4 font-bold">404</div>
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Página No Encontrada</h1>
        <p className="text-gray-600 mb-6">La ruta que buscas no existe o fue movida.</p>
        <a
          href="/login"
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md transition-colors"
        >
          Ir al Inicio
        </a>
      </div>
    </div>
  )
}
