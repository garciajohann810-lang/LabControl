import React, { useState, useEffect } from 'react'
import API, { formatZodErrors } from '../services/api'

export default function ResourcesPanel() {
  const [resources, setResources] = useState([])
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [loading, setLoading] = useState(false)
  const [creating, setCreating] = useState(false)
  const [formData, setFormData] = useState({ name: '', category: '', type: 'CANTIDAD', stockTotal: '', serialText: '' })

  const loadResources = async () => {
    try {
      setLoading(true); setError('')
      const res = await API.get('/inventory?includeInactive=true')
      const list = res.data || res
      setResources(Array.isArray(list) ? list : [])
    } catch (err) {
      const detail = err.errors ? formatZodErrors(err.errors) : ''
      setError(detail ? `${err.message}: ${detail}` : (err.message || 'Error al cargar recursos'))
    } finally { setLoading(false) }
  }

  useEffect(() => { loadResources() }, [])

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    setError(''); setSuccessMsg('')
    try {
      setCreating(true)
      const payload = { name: formData.name, category: formData.category, type: formData.type }
      if (formData.type === 'CANTIDAD') {
        payload.stockTotal = Number(formData.stockTotal)
      } else if (formData.type === 'SERIE') {
        payload.serialNumbers = formData.serialText.split('\n').map(s => s.trim()).filter(s => s.length > 0)
      }
      await API.post('/inventory', payload)
      setSuccessMsg('Recurso creado exitosamente.')
      setFormData({ name: '', category: '', type: 'CANTIDAD', stockTotal: '', serialText: '' })
      await loadResources()
    } catch (err) {
      const detail = err.errors ? formatZodErrors(err.errors) : ''
      setError(detail ? `${err.message}: ${detail}` : (err.message || 'Error al crear recurso'))
    } finally { setCreating(false) }
  }

  const handleDeactivate = async (id) => {
    if (!window.confirm('¿Está seguro de dar de baja este recurso?')) return
    setError(''); setSuccessMsg('')
    try {
      await API.delete(`/inventory/${id}`)
      setSuccessMsg('Recurso dado de baja correctamente.')
      await loadResources()
    } catch (err) {
      const detail = err.errors ? formatZodErrors(err.errors) : ''
      setError(detail ? `${err.message}: ${detail}` : (err.message || 'Error al dar de baja el recurso'))
    }
  }
  return (
    <div className="bg-white shadow rounded-lg p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800">Gestión de Recursos de Inventario</h2>
        <button onClick={loadResources} className="px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded text-sm text-gray-700 font-medium">Actualizar</button>
      </div>
      {error && <div className="bg-red-50 border-l-4 border-red-400 p-3 text-red-700 text-sm">{error}</div>}
      {successMsg && <div className="bg-green-50 border-l-4 border-green-400 p-3 text-green-700 text-sm">{successMsg}</div>}
      <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 space-y-4">
        <h3 className="text-md font-semibold text-gray-700">Dar de alta nuevo recurso</h3>
        <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Nombre</label>
            <input type="text" name="name" required value={formData.name} onChange={handleChange} placeholder="Ej. Multímetro" className="w-full px-3 py-2 border border-gray-300 rounded text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Categoría</label>
            <input type="text" name="category" required value={formData.category} onChange={handleChange} placeholder="Ej. Herramientas" className="w-full px-3 py-2 border border-gray-300 rounded text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Tipo</label>
            <select name="type" value={formData.type} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded text-sm bg-white">
              <option value="CANTIDAD">CANTIDAD</option>
              <option value="SERIE">SERIE</option>
            </select>
          </div>
          {formData.type === 'CANTIDAD' ? (
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Stock Total</label>
              <input type="number" name="stockTotal" required min="1" value={formData.stockTotal} onChange={handleChange} placeholder="Ej. 10" className="w-full px-3 py-2 border border-gray-300 rounded text-sm" />
            </div>
          ) : (
            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-gray-600 mb-1">Números de Serie (una por línea, sin líneas vacías)</label>
              <textarea name="serialText" rows="3" required value={formData.serialText} onChange={handleChange} placeholder={"SN-001\nSN-002"} className="w-full px-3 py-2 border border-gray-300 rounded text-sm font-mono"></textarea>
            </div>
          )}
          <div className="md:col-span-4 flex justify-end">
            <button type="submit" disabled={creating} className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-6 rounded text-sm disabled:opacity-50">{creating ? 'Guardando...' : 'Crear Recurso'}</button>
          </div>
        </form>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Categoría</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tipo</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock Disp. / Total</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Series / Unidades</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Activo</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading && resources.length === 0 ? (
              <tr><td colSpan="8" className="px-6 py-4 text-center text-sm text-gray-500">Cargando...</td></tr>
            ) : resources.length === 0 ? (
              <tr><td colSpan="8" className="px-6 py-4 text-center text-sm text-gray-500">No hay recursos.</td></tr>
            ) : (
              resources.map(item => {
                const isActive = item.active !== false && item.active !== 0
                return (
                  <tr key={item.id} className={!isActive ? 'bg-gray-50 text-gray-400' : ''}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.id}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.category}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded ${item.type === 'SERIE' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'}`}>{item.type}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.type === 'CANTIDAD' ? `${item.stockAvailable ?? 0} / ${item.stockTotal ?? 0}` : '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-500 max-w-xs">
                      {item.type === 'SERIE' && item.serialUnits && item.serialUnits.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {item.serialUnits.map(u => (
                            <span key={u.id} className={`px-1.5 py-0.5 text-xs rounded border ${u.status === 'DISPONIBLE' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-yellow-50 text-yellow-700 border-yellow-200'}`} title={u.status}>
                              {u.serialNumber} ({u.status})
                            </span>
                          ))}
                        </div>
                      ) : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{isActive ? 'Activo' : 'Inactivo'}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      {isActive && (
                        <button onClick={() => handleDeactivate(item.id)} className="text-red-600 hover:text-red-900 bg-red-50 hover:bg-red-100 px-3 py-1 rounded text-xs">Dar de baja</button>
                      )}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
