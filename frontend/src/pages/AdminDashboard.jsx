import React, { useState, useEffect } from 'react'
import Navbar from '../components/Navbar'
import API, { formatZodErrors } from '../services/api'

export default function AdministradorDashboard() {
  const [loans, setLoans] = useState([])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadLoans = async () => {
    try {
      const res = await API.get('/loans')
      setLoans(res.data || res)
    } catch (err) {
      const detail = err.errors ? formatZodErrors(err.errors) : ''
      setError(detail ? `${err.message}: ${detail}` : (err.message || 'Error al cargar solicitudes'))
    }
  }

  useEffect(() => {
    loadLoans()
  }, [])

  const handleApprove = async (id) => {
    setError('')
    setSuccess('')
    try {
      await API.patch(`/loans/${id}/resolve`, { action: 'APROBAR' })
      setSuccess(`Solicitud #${id} aprobada correctamente`)
      loadLoans()
    } catch (err) {
      const detail = err.errors ? formatZodErrors(err.errors) : ''
      setError(detail ? `${err.message}: ${detail}` : (err.message || 'Error al aprobar la solicitud'))
    }
  }

  const handleReject = async (id) => {
    setError('')
    setSuccess('')
    try {
      await API.patch(`/loans/${id}/resolve`, { action: 'RECHAZAR' })
      setSuccess(`Solicitud #${id} rechazada`)
      loadLoans()
    } catch (err) {
      const detail = err.errors ? formatZodErrors(err.errors) : ''
      setError(detail ? `${err.message}: ${detail}` : (err.message || 'Error al rechazar la solicitud'))
    }
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar roleTitle="Docente" />
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8 space-y-6">
        
        {error && <div className="bg-red-50 border-l-4 border-red-400 p-4 text-red-700">{error}</div>}
        {success && <div className="bg-green-50 border-l-4 border-green-400 p-4 text-green-700">{success}</div>}

        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Solicitudes Dirigidas a Mi Asesoría</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Alumno</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Recurso</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha Acordada</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {loans.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-4 text-center text-sm text-gray-500">No hay solicitudes pendientes o asignadas.</td>
                  </tr>
                ) : (
                  loans.map(loan => (
                    <tr key={loan.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{loan.id}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{loan.student?.name || loan.student_id}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{loan.equipment?.name || loan.equipment_id}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(loan.scheduled_at).toLocaleString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                          ${loan.status === 'PENDIENTE' ? 'bg-yellow-100 text-yellow-800' :
                            loan.status === 'APROBADA' ? 'bg-green-100 text-green-800' :
                            loan.status === 'RECHAZADA' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'}`}>
                          {loan.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                        {loan.status === 'PENDIENTE' ? (
                          <>
                            <button
                              onClick={() => handleApprove(loan.id)}
                              className="text-green-600 hover:text-green-900 bg-green-50 px-3 py-1 rounded"
                            >
                              Aprobar
                            </button>
                            <button
                              onClick={() => handleReject(loan.id)}
                              className="text-red-600 hover:text-red-900 bg-red-50 px-3 py-1 rounded"
                            >
                              Rechazar
                            </button>
                          </>
                        ) : (
                          <span className="text-gray-400">Resuelta</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </main>
    </div>
  )
}
