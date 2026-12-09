import React, { useState, useEffect } from 'react'
import Navbar from '../components/Navbar'
import API, { formatZodErrors } from '../services/api'
import IncidentsPanel from '../components/IncidentsPanel'
import InventoryStatusPanel from '../components/InventoryStatusPanel'


export default function EncargadoDashboard() {
  const [loans, setLoans] = useState([])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [deliveryLoan, setDeliveryLoan] = useState(null)
  const [deliverySel, setDeliverySel] = useState({})
  const [serialUnitsMap, setSerialUnitsMap] = useState({})
  const [returnLoan, setReturnLoan] = useState(null)
  const [returnForm, setReturnForm] = useState({})
  const [loading, setLoading] = useState(false)

  const loadLoans = async () => {
    try {
      const res = await API.get('/loans')
      setLoans(res.data || res)
    } catch (err) {
      const detail = err.errors ? formatZodErrors(err.errors) : ''
      setError(detail ? `${err.message}: ${detail}` : (err.message || 'Error al cargar solicitudes'))
    }
  }

  useEffect(() => { loadLoans() }, [])

  const openDeliver = async (loan) => {
    setError(''); setSuccess(''); setDeliveryLoan(loan); setDeliverySel({})
    const unitsMap = {}
    try {
      for (const item of loan.loanItems || []) {
        if (item.resource?.type?.toUpperCase() === 'SERIE' && item.resource?.id) {
          try {
            const inv = await API.get(`/inventory/${item.resource.id}`)
            unitsMap[item.resource.id] = (inv.data?.serialUnits || inv.serialUnits || []).filter(u => u.status === 'DISPONIBLE')
          } catch { unitsMap[item.resource.id] = [] }
        }
      }
      setSerialUnitsMap(unitsMap)
    } catch (err) {
      setError(err.message || 'Error al cargar unidades')
    }
  }

  const submitDeliver = async (e) => {
    e.preventDefault()
    if (!deliveryLoan) return
    setError(''); setSuccess('')
    try {
      setLoading(true)
      const items = (deliveryLoan.loanItems || []).map(i => ({
        loanItemId: Number(i.id),
        serialUnitId: i.resource?.type?.toUpperCase() === 'SERIE' ? Number(deliverySel[i.id]) : undefined
      }))
      await API.post(`/loans/${deliveryLoan.id}/deliver`, { items })
      setSuccess(`Préstamo #${deliveryLoan.id} entregado`)
      setDeliveryLoan(null); loadLoans()
    } catch (err) {
      const detail = err.errors ? formatZodErrors(err.errors) : ''
      setError(detail ? `${err.message}: ${detail}` : (err.message || 'Error al entregar'))
    } finally { setLoading(false) }
  }

  const openReturn = (loan) => {
    setError(''); setSuccess(''); setReturnLoan(loan)
    const form = {}
    ;(loan.loanItems || []).forEach(i => {
      form[i.id] = { damaged: false, damagedQuantity: 0, incidentDescription: '' }
    })
    setReturnForm(form)
  }

  const submitReturn = async (e) => {
    e.preventDefault()
    if (!returnLoan) return
    setError(''); setSuccess('')
    try {
      setLoading(true)
      const items = (returnLoan.loanItems || []).map(i => {
        const f = returnForm[i.id] || {}
        return {
          loanItemId: Number(i.id),
          damaged: Boolean(f.damaged),
          damagedQuantity: Number(f.damagedQuantity || 0),
          incidentDescription: f.incidentDescription || ''
        }
      })
      await API.post(`/loans/${returnLoan.id}/return`, { items })
      setSuccess(`Préstamo #${returnLoan.id} devuelto`)
      setReturnLoan(null); loadLoans()
    } catch (err) {
      const detail = err.errors ? formatZodErrors(err.errors) : ''
      setError(detail ? `${err.message}: ${detail}` : (err.message || 'Error al devolver'))
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar roleTitle="Encargado" />
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8 space-y-6">
        {error && <div className="bg-red-50 border-l-4 border-red-400 p-4 text-red-700 whitespace-pre-wrap">{error}</div>}
        {success && <div className="bg-green-50 border-l-4 border-green-400 p-4 text-green-700">{success}</div>}

        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Gestión de Préstamos</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Alumno</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Recurso</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Acciones</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {loans.length === 0 ? (
                  <tr><td colSpan="5" className="px-6 py-4 text-center text-sm text-gray-500">No hay solicitudes.</td></tr>
                ) : (
                  loans.map(loan => (
                    <tr key={loan.id}>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">{loan.id}</td>
                      <td className="px-6 py-4 text-sm text-gray-500">{loan.student?.name || loan.student_id}</td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {loan.loanItems ? loan.loanItems.map(i => i.resource?.name).filter(Boolean).join(', ') : (loan.equipment?.name || loan.equipment_id)}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 inline-flex text-xs font-semibold rounded-full ${
                          loan.status === 'APROBADA' ? 'bg-blue-100 text-blue-800' :
                          loan.status === 'ENTREGADA' ? 'bg-indigo-100 text-indigo-800' :
                          loan.status === 'DEVUELTA' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        }`}>{loan.status}</span>
                      </td>
                      <td className="px-6 py-4 text-sm space-x-2">
                        {loan.status === 'APROBADA' && (
                          <button onClick={() => openDeliver(loan)} className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded">Entregar</button>
                        )}
                        {loan.status === 'ENTREGADA' && (
                          <button onClick={() => openReturn(loan)} className="bg-green-50 text-green-600 px-3 py-1 rounded">Devolver</button>
                        )}
                        {loan.status !== 'APROBADA' && loan.status !== 'ENTREGADA' && <span className="text-gray-400">{loan.status}</span>}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {deliveryLoan && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg max-w-lg w-full p-6 shadow-xl space-y-4">
              <h3 className="text-lg font-bold">Entregar Préstamo #{deliveryLoan.id}</h3>
              <form onSubmit={submitDeliver} className="space-y-4">
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {(deliveryLoan.loanItems || []).map(item => {
                    const isSerie = item.resource?.type?.toUpperCase() === 'SERIE'
                    const units = serialUnitsMap[item.resource?.id] || []
                    return (
                      <div key={item.id} className="border p-3 rounded bg-gray-50 space-y-2">
                        <p className="text-sm font-medium">Recurso: {item.resource?.name} ({item.resource?.type})</p>
                        {isSerie && (
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Unidad:</label>
                            <select required value={deliverySel[item.id] || ''} onChange={e => setDeliverySel({...deliverySel, [item.id]: e.target.value})} className="w-full border p-2 rounded text-sm bg-white">
                              <option value="">Seleccione...</option>
                              {units.map(u => <option key={u.id} value={u.id}>Serie: {u.serialNumber}</option>)}
                            </select>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
                <div className="flex justify-end space-x-2">
                  <button type="button" onClick={() => setDeliveryLoan(null)} className="px-4 py-2 bg-gray-200 rounded text-sm">Cancelar</button>
                  <button type="submit" disabled={loading} className="px-4 py-2 bg-indigo-600 text-white rounded text-sm">Confirmar</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {returnLoan && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg max-w-lg w-full p-6 shadow-xl space-y-4">
              <h3 className="text-lg font-bold">Devolución Préstamo #{returnLoan.id}</h3>
              <form onSubmit={submitReturn} className="space-y-4">
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {(returnLoan.loanItems || []).map(item => {
                    const isCantidad = item.resource?.type?.toUpperCase() === 'CANTIDAD'
                    const f = returnForm[item.id] || {}
                    return (
                      <div key={item.id} className="border p-3 rounded bg-gray-50 space-y-2">
                        <p className="text-sm font-medium">Recurso: {item.resource?.name} (Cant: {item.quantity})</p>
                        <div className="flex items-center space-x-2">
                          <input type="checkbox" id={`d-${item.id}`} checked={f.damaged} onChange={e => setReturnForm({...returnForm, [item.id]: {...f, damaged: e.target.checked}})} className="h-4 w-4 text-red-600" />
                          <label htmlFor={`d-${item.id}`} className="text-sm">¿Dañado?</label>
                        </div>
                        {isCantidad && (
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Cantidad Dañada:</label>
                            <input type="number" min="0" max={item.quantity} value={f.damagedQuantity} onChange={e => setReturnForm({...returnForm, [item.id]: {...f, damagedQuantity: Number(e.target.value)}})} className="w-full border p-2 rounded text-sm bg-white" />
                          </div>
                        )}
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">Descripción:</label>
                          <textarea rows="2" value={f.incidentDescription} onChange={e => setReturnForm({...returnForm, [item.id]: {...f, incidentDescription: e.target.value}})} placeholder="Descripción del incidente..." className="w-full border p-2 rounded text-sm bg-white" />
                        </div>
                      </div>
                    )
                  })}
                </div>
                <div className="flex justify-end space-x-2">
                  <button type="button" onClick={() => setReturnLoan(null)} className="px-4 py-2 bg-gray-200 rounded text-sm">Cancelar</button>
                  <button type="submit" disabled={loading} className="px-4 py-2 bg-green-600 text-white rounded text-sm">Confirmar</button>
                </div>
              </form>
            </div>
          </div>
        )}

        <IncidentsPanel />
        <InventoryStatusPanel />

      </main>
    </div>
  )
}
