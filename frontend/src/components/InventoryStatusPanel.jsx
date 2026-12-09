import React, { useState, useEffect } from 'react'
import API, { formatZodErrors } from '../services/api'

export default function InventoryStatusPanel() {
  const [inventory, setInventory] = useState([])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const loadInventory = async () => {
    try {
      setLoading(true)
      const res = await API.get('/inventory')
      setInventory(res.data || res)
    } catch (err) {
      const detail = err.errors ? formatZodErrors(err.errors) : ''
      setError(detail ? `${err.message}: ${detail}` : (err.message || 'Error al cargar inventario'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadInventory()
  }, [])

  const handleStatusChange = async (resourceId, targetStatus, quantityOrUnit, sourceStatus = 'DANADO') => {
    setError('')
    setSuccess('')
    try {
      setLoading(true)
      const payload = { status: targetStatus }
      if (typeof quantityOrUnit === 'object' && quantityOrUnit !== null && quantityOrUnit.type === 'SERIE') {
        payload.serialUnitId = Number(quantityOrUnit.id)
      } else if (typeof quantityOrUnit === 'number') {
        payload.quantity = Number(quantityOrUnit)
        payload.sourceStatus = sourceStatus
      }
      await API.patch(`/inventory/${resourceId}/status`, payload)
      setSuccess(`Estado actualizado exitosamente a ${targetStatus}`)
      loadInventory()
    } catch (err) {
      const detail = err.errors ? formatZodErrors(err.errors) : ''
      setError(detail ? `${err.message}: ${detail}` : (err.message || 'Error al actualizar estado'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-800">Estado de Inventario y Unidades</h2>
        <button onClick={loadInventory} className="px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded text-sm text-gray-700 font-medium">Actualizar</button>
      </div>
      {error && <div className="mb-4 bg-red-50 border-l-4 border-red-400 p-3 text-red-700 text-sm">{error}</div>}
      {success && <div className="mb-4 bg-green-50 border-l-4 border-green-400 p-3 text-green-700 text-sm">{success}</div>}
      <div className="space-y-6">
        {inventory.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-4">No hay recursos en el inventario.</p>
        ) : (
          inventory.map(item => {
            const isCantidad = item.type?.toUpperCase() === 'CANTIDAD'
            const isSerie = item.type?.toUpperCase() === 'SERIE'
            return (
              <div key={item.id} className="border rounded-lg p-4 bg-gray-50 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-base font-semibold text-gray-900">{item.name} <span className="text-xs font-normal text-gray-500">({item.type})</span></h3>
                    {item.category && <p className="text-xs text-gray-600">Categoría: {item.category}</p>}
                  </div>
                  <span className="text-xs bg-indigo-50 text-indigo-700 font-medium px-2 py-1 rounded">Total: {item.stockTotal}</span>
                </div>
                {isCantidad && (
                  <div className="space-y-3 pt-2 border-t border-gray-200">
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div className="bg-white p-2 rounded border shadow-sm">
                        <span className="text-gray-500 block text-xs">Disponible</span>
                        <span className="font-semibold text-green-600 text-base">{item.stockAvailable ?? 0}</span>
                      </div>
                      <div className="bg-white p-2 rounded border shadow-sm">
                        <span className="text-gray-500 block text-xs">Dañado</span>
                        <span className="font-semibold text-red-600 text-base">{item.stockDamaged ?? 0}</span>
                      </div>
                      <div className="bg-white p-2 rounded border shadow-sm">
                        <span className="text-gray-500 block text-xs">Mantenimiento</span>
                        <span className="font-semibold text-amber-600 text-base">{item.stockMaintenance ?? 0}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2 items-center text-sm">
                      <span className="text-xs font-medium text-gray-700">Acciones:</span>
                      {item.stockDamaged > 0 && (
                        <>
                          <button onClick={() => handleStatusChange(item.id, 'MANTENIMIENTO', 1, 'DANADO')} disabled={loading} className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs font-medium">Enviar 1 Dañado a Mantenimiento</button>
                          <button onClick={() => handleStatusChange(item.id, 'DISPONIBLE', 1, 'DANADO')} disabled={loading} className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-xs font-medium">Restaurar 1 Dañado a Disponible</button>
                        </>
                      )}
                      {item.stockMaintenance > 0 && (
                        <button onClick={() => handleStatusChange(item.id, 'DISPONIBLE', 1, 'MANTENIMIENTO')} disabled={loading} className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-xs font-medium">Liberar 1 de Mantenimiento a Disponible</button>
                      )}
                      {item.stockAvailable > 0 && (
                        <button onClick={() => handleStatusChange(item.id, 'MANTENIMIENTO', 1, 'DISPONIBLE')} disabled={loading} className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs font-medium">Enviar 1 Disponible a Mantenimiento</button>
                      )}
                    </div>
                  </div>
                )}



                {isSerie && (
                  <div className="space-y-2 pt-2 border-t border-gray-200">
                    <p className="text-xs font-medium text-gray-700">Unidades Serializadas:</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                      {(item.serialUnits || []).map(unit => (
                        <div key={unit.id} className="bg-white p-2 rounded border flex justify-between items-center text-xs">
                          <div>
                            <span className="font-semibold text-gray-800">{unit.serialNumber}</span>
                            <span className={`ml-2 px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                              unit.status === 'DISPONIBLE' ? 'bg-green-100 text-green-800' :
                              unit.status === 'PRESTADO' ? 'bg-blue-100 text-blue-800' :
                              unit.status === 'DANADO' ? 'bg-red-100 text-red-800' :
                              unit.status === 'MANTENIMIENTO' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-800'
                            }`}>{unit.status}</span>
                          </div>
                          <div className="space-x-1 flex">
                            {unit.status !== 'DISPONIBLE' && unit.status !== 'PRESTADO' && (
                              <button onClick={() => handleStatusChange(item.id, 'DISPONIBLE', { type: 'SERIE', id: unit.id })} disabled={loading} className="px-2 py-1 bg-green-50 hover:bg-green-100 text-green-700 rounded text-[11px] font-medium">Disponible</button>
                            )}
                            {unit.status !== 'MANTENIMIENTO' && unit.status !== 'PRESTADO' && (
                              <button onClick={() => handleStatusChange(item.id, 'MANTENIMIENTO', { type: 'SERIE', id: unit.id })} disabled={loading} className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded text-[11px] font-medium">Mantenimiento</button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
