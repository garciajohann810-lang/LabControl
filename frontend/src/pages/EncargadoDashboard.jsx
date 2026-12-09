import React, { useState, useEffect } from 'react'
import Navbar from '../components/Navbar'
import API, { formatZodErrors } from '../services/api'

export default function EncargadoDashboard() {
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

  const handleDeliver = async (id) => {
    setError('')
    setSuccess('')
    try {
      await API.post(`/loans/${id}/deliver`)
      setSuccess(`Préstamo #${id} entregado correctamente`)
      loadLoans()
    } catch (err) {
      const detail = err.errors ? formatZodErrors(err.errors) : ''
      setError(detail ? `${err.message}: ${detail}` : (err.message || 'Error al registrar entrega'))
    }
  }

  const handleReturn = async (id, condition) => {
    setError('')
    setSuccess('')
    try {
      await API.post(`/loans/${id}/return`, { condition })
      setSuccess(`Préstamo #${id} devuelto correctamente (${condition})`)
      loadLoans()
    } catch (err) {
      const detail = err.errors ? formatZodErrors(err.errors) : ''
      setError(detail ? `${err.message}: ${detail}` : (err.message || 'Error al registrar devolución'))
    }
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar roleTitle="Encargado" />
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8 space-y-6">
        
        {error && <div className="bg-red-50 border-l-4 border-red-400 p-4 text-red-700">{error}</div>}
        {success && <div className="bg-green-50 border-l-4 border-green-400 p-4 text-green-700">{success}</div>}

        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Gestión de Préstamos (Entregas y Devoluciones)</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Alumno</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Recurso</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {loans.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-4 text-center text-sm text-gray-500">No hay solicitudes registradas.</td>
                  </tr>
                ) : (
                  loans.map(loan => (
                    <tr key={loan.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{loan.id}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{loan.student?.name || loan.student_id}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{loan.equipment?.name || loan.equipment_id}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                          ${loan.status === 'APROBADA' ? 'bg-blue-100 text-blue-800' :
                            loan.status === 'ENTREGADA' ? 'bg-indigo-100 text-indigo-800' :
                            loan.status === 'DEVUELTA' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                          {loan.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                        {loan.status === 'APROBADA' && (
                          <button
                            onClick={() => handleDeliver(loan.id)}
                            className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 px-3 py-1 rounded"
                          >
                            Registrar Entrega
                          </button>
                        )}
                        {loan.status === 'ENTREGADA' && (
                          <>
                            <button
                              onClick={() => handleReturn(loan.id, 'BUENO')}
                              className="text-green-600 hover:text-green-900 bg-green-50 px-3 py-1 rounded"
                            >
                              Devolver (Bueno)
                            </button>
                            <button
                              onClick={() => handleReturn(loan.id, 'DANADO')}
                              className="text-red-600 hover:text-red-900 bg-red-50 px-3 py-1 rounded"
                            >
                              Devolver (Dañado)
                            </button>
                          </>
                        )}
                        {loan.status !== 'APROBADA' && loan.status !== 'ENTREGADA' && (
                          <span className="text-gray-400">{loan.status}</span>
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
