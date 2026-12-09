import React, { useState, useEffect } from 'react'
import API, { formatZodErrors } from '../services/api'

export default function ReportsPanel() {
  const [reportData, setReportData] = useState(null)
  const [filterType, setFilterType] = useState('all')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const loadReports = async (type = 'all') => {
    try {
      setLoading(true); setError('')
      const res = await API.get(`/reports?type=${type}`)
      setReportData(res.data || res)
    } catch (err) {
      const detail = err.errors ? formatZodErrors(err.errors) : ''
      setError(detail ? `${err.message}: ${detail}` : (err.message || 'Error al cargar reportes'))
    } finally { setLoading(false) }
  }

  useEffect(() => { loadReports(filterType) }, [filterType])

  return (
    <div className="bg-white shadow rounded-lg p-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Panel de Reportes e Historial (ROLE_ADMIN)</h2>
          <p className="text-sm text-gray-500">Datos obtenidos de GET /reports</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700">Filtro:</label>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="px-3 py-1.5 border border-gray-300 rounded text-sm bg-white">
            <option value="all">Todos (all)</option>
            <option value="active">Activos (active)</option>
          </select>
          <button onClick={() => loadReports(filterType)} className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded text-sm text-gray-700 font-medium">Actualizar</button>
        </div>
      </div>
      {error && <div className="bg-red-50 border-l-4 border-red-400 p-3 text-red-700 text-sm">{error}</div>}
      {loading && !reportData ? (
        <div className="text-center py-8 text-gray-500">Cargando reportes...</div>
      ) : reportData ? (
        <div className="space-y-8">
          {reportData.summary && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider">Total Préstamos</p>
                <p className="text-2xl font-bold text-blue-900 mt-1">{reportData.summary.totalLoans ?? 0}</p>
              </div>
              <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
                <p className="text-xs font-semibold text-green-600 uppercase tracking-wider">Préstamos Activos</p>
                <p className="text-2xl font-bold text-green-900 mt-1">{reportData.summary.activeLoansCount ?? 0}</p>
              </div>
              <div className="bg-red-50 border border-red-200 p-4 rounded-lg">
                <p className="text-xs font-semibold text-red-600 uppercase tracking-wider">Total Incidencias</p>
                <p className="text-2xl font-bold text-red-900 mt-1">{reportData.summary.totalIncidentsCount ?? 0}</p>
              </div>
            </div>
          )}
          {reportData.usageStats && reportData.usageStats.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-gray-800">Estadísticas de Uso de Recursos</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Recurso ID</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Nombre</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Total Préstamos</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200 text-sm">
                    {reportData.usageStats.map((stat, i) => (
                      <tr key={i}>
                        <td className="px-4 py-2 text-gray-900">{stat.resourceId || stat.id || '-'}</td>
                        <td className="px-4 py-2 font-medium text-gray-900">{stat.resourceName || stat.name || '-'}</td>
                        <td className="px-4 py-2 text-gray-600">{stat.totalLoans || stat.count || 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}
