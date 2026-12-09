import React, { useState, useEffect } from 'react'
import API, { formatZodErrors } from '../services/api'

export default function IncidentsPanel() {
  const [incidents, setIncidents] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const loadIncidents = async () => {
    try {
      setLoading(true)
      const res = await API.get('/incidents')
      setIncidents(res.data || res)
    } catch (err) {
      const detail = err.errors ? formatZodErrors(err.errors) : ''
      setError(detail ? `${err.message}: ${detail}` : (err.message || 'Error al cargar incidencias'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadIncidents()
  }, [])

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-800">Incidencias Registradas</h2>
        <button
          onClick={loadIncidents}
          className="px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded text-sm text-gray-700 font-medium"
        >
          Actualizar
        </button>
      </div>

      {error && <div className="mb-4 bg-red-50 border-l-4 border-red-400 p-3 text-red-700 text-sm">{error}</div>}

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Recurso</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cantidad</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Descripción</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Reportado por</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading && incidents.length === 0 ? (
              <tr><td colSpan="6" className="px-6 py-4 text-center text-sm text-gray-500">Cargando incidencias...</td></tr>
            ) : incidents.length === 0 ? (
              <tr><td colSpan="6" className="px-6 py-4 text-center text-sm text-gray-500">No hay incidencias registradas.</td></tr>
            ) : (
              incidents.map(inc => (
                <tr key={inc.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">#{inc.id}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {inc.resource?.name || `Recurso #${inc.resource_id}`}
                    {inc.serialUnit?.serialNumber && ` (Serie: ${inc.serialUnit.serialNumber})`}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{inc.quantity || 1}</td>
                  <td className="px-6 py-4 text-sm text-gray-700 max-w-xs truncate" title={inc.description}>
                    {inc.description || 'Sin descripción'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {inc.created_at ? new Date(inc.created_at).toLocaleString() : 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {inc.reportedBy?.name || inc.reported_by_id || 'N/A'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
