import React, { useState, useEffect } from 'react'
import Navbar from '../components/Navbar'
import API, { formatZodErrors } from '../services/api'

export default function AlumnoDashboard() {
  const [inventory, setInventory] = useState([])
  const [teachers, setTeachers] = useState([])
  const [myLoans, setMyLoans] = useState([])
  const [selectedItem, setSelectedItem] = useState('')
  const [selectedTeacher, setSelectedTeacher] = useState('')
  const [scheduledAt, setScheduledAt] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const loadData = async () => {
    try {
      const [invRes, teachRes, loansRes] = await Promise.all([
        API.get('/inventory'),
        API.get('/users/teachers'),
        API.get('/loans')
      ])
      setInventory(invRes.data || invRes)
      setTeachers(teachRes.data || teachRes)
      setMyLoans(loansRes.data || loansRes)
    } catch (err) {
      const detail = err.errors ? formatZodErrors(err.errors) : ''
      setError(detail ? `${err.message}: ${detail}` : (err.message || 'Error al cargar datos del sistema'))
    }
  }

  useEffect(() => { loadData() }, [])

  const handleCreateLoan = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (!selectedItem || !selectedTeacher || !scheduledAt) {
      setError('Por favor selecciona recurso, docente y fecha/hora acordada')
      return
    }
    try {
      setLoading(true)
      await API.post('/loans', {
        teacherId: Number(selectedTeacher),
        scheduledAt: new Date(scheduledAt).toISOString(),
        items: [
          {
            resourceId: Number(selectedItem),
            quantity: Number(quantity)
          }
        ]
      })
      setSuccess('Solicitud creada exitosamente')
      setSelectedItem('')
      setSelectedTeacher('')
      setScheduledAt('')
      setQuantity(1)
      loadData()
    } catch (err) {
      const detail = err.errors ? formatZodErrors(err.errors) : ''
      setError(detail ? `${err.message}: ${detail}` : (err.message || 'Error al crear la solicitud'))
    } finally {
      setLoading(false)
    }
  }

  const handleCancelLoan = async (id) => {
    if (!window.confirm('¿Estás seguro de cancelar esta solicitud?')) return
    try {
      await API.patch(`/loans/${id}/cancel`)
      setSuccess('Solicitud cancelada correctamente')
      loadData()
    } catch (err) {
      const detail = err.errors ? formatZodErrors(err.errors) : ''
      setError(detail ? `${err.message}: ${detail}` : (err.message || 'Error al cancelar'))
    }
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar roleTitle="Alumno" />
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8 space-y-8">
        {error && <div className="bg-red-50 p-4 text-red-700">{error}</div>}
        {success && <div className="bg-green-50 p-4 text-green-700">{success}</div>}

        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-bold mb-4">Crear Nueva Solicitud</h2>
          <form onSubmit={handleCreateLoan} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium">Recurso</label>
              <select value={selectedItem} onChange={(e) => setSelectedItem(e.target.value)} required className="mt-1 block w-full border p-2 rounded">
                <option value="">Seleccione...</option>
                {inventory.map(item => (
                  <option key={item.id} value={item.id}>{item.name} ({item.type})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium">Docente</label>
              <select value={selectedTeacher} onChange={(e) => setSelectedTeacher(e.target.value)} required className="mt-1 block w-full border p-2 rounded">
                <option value="">Seleccione...</option>
                {teachers.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium">Fecha y Hora</label>
              <input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} required className="mt-1 block w-full border p-2 rounded" />
            </div>
            <div>
              <label className="block text-sm font-medium">Cantidad</label>
              <input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} required className="mt-1 block w-full border p-2 rounded" />
            </div>
            <div className="md:col-span-2">
              <button type="submit" disabled={loading} className="bg-blue-600 text-white py-2 px-4 rounded">Enviar</button>
            </div>
          </form>
        </div>

        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-bold mb-4">Mis Solicitudes</h2>
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr>
                <th className="px-6 py-3 text-left">ID</th>
                <th className="px-6 py-3 text-left">Estado</th>
                <th className="px-6 py-3 text-left">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {myLoans.map(loan => (
                <tr key={loan.id}>
                  <td className="px-6 py-4">{loan.id}</td>
                  <td className="px-6 py-4">{loan.status}</td>
                  <td className="px-6 py-4">
                    {loan.status === 'PENDIENTE' && (
                      <button onClick={() => handleCancelLoan(loan.id)} className="text-red-600">Cancelar</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  )
}
