import React, { useState, useEffect } from 'react'
import API, { formatZodErrors } from '../services/api'

export default function UsersPanel() {
  const [users, setUsers] = useState([])
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'ROLE_ALUMNO' })
  const [creating, setCreating] = useState(false)

  const loadUsers = async () => {
    try {
      setLoading(true); setError('')
      const res = await API.get('/users')
      const userList = res.data || res
      setUsers(Array.isArray(userList) ? userList : [])
    } catch (err) {
      const detail = err.errors ? formatZodErrors(err.errors) : ''
      setError(detail ? `${err.message}: ${detail}` : (err.message || 'Error al cargar usuarios'))
    } finally { setLoading(false) }
  }

  useEffect(() => { loadUsers() }, [])

  const handleCreateChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleCreateUser = async (e) => {
    e.preventDefault()
    setError(''); setSuccessMsg('')
    try {
      setCreating(true)
      await API.post('/users', formData)
      setSuccessMsg('Usuario creado exitosamente.')
      setFormData({ name: '', email: '', password: '', role: 'ROLE_ALUMNO' })
      await loadUsers()
    } catch (err) {
      const detail = err.errors ? formatZodErrors(err.errors) : ''
      setError(detail ? `${err.message}: ${detail}` : (err.message || 'Error al crear usuario'))
    } finally { setCreating(false) }
  }

  const handleRoleChange = async (userId, newRole) => {
    setError(''); setSuccessMsg('')
    try {
      await API.put(`/users/${userId}`, { role: newRole })
      setSuccessMsg('Rol actualizado correctamente.')
      await loadUsers()
    } catch (err) {
      const detail = err.errors ? formatZodErrors(err.errors) : ''
      setError(detail ? `${err.message}: ${detail}` : (err.message || 'Error al actualizar el rol'))
    }
  }

  const handleDeactivate = async (userId) => {
    if (!window.confirm('¿Está seguro de dar de baja a este usuario?')) return
    setError(''); setSuccessMsg('')
    try {
      await API.put(`/users/${userId}`, { active: false })
      setSuccessMsg('Usuario dado de baja correctamente.')
      await loadUsers()
    } catch (err) {
      const detail = err.errors ? formatZodErrors(err.errors) : ''
      setError(detail ? `${err.message}: ${detail}` : (err.message || 'Error al dar de baja al usuario'))
    }
  }

  return (
    <div className="bg-white shadow rounded-lg p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800">Gestión de Usuarios</h2>
        <button onClick={loadUsers} className="px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded text-sm text-gray-700 font-medium">Actualizar</button>
      </div>
      {error && <div className="bg-red-50 border-l-4 border-red-400 p-3 text-red-700 text-sm">{error}</div>}
      {successMsg && <div className="bg-green-50 border-l-4 border-green-400 p-3 text-green-700 text-sm">{successMsg}</div>}
      <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
        <h3 className="text-md font-semibold text-gray-700 mb-3">Registrar Nuevo Usuario</h3>
        <form onSubmit={handleCreateUser} className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Nombre</label>
            <input type="text" name="name" required value={formData.name} onChange={handleCreateChange} placeholder="Nombre" className="w-full px-3 py-2 border border-gray-300 rounded text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Email</label>
            <input type="email" name="email" required value={formData.email} onChange={handleCreateChange} placeholder="Correo" className="w-full px-3 py-2 border border-gray-300 rounded text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Contraseña</label>
            <input type="password" name="password" required value={formData.password} onChange={handleCreateChange} placeholder="Contraseña" className="w-full px-3 py-2 border border-gray-300 rounded text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Rol</label>
            <select name="role" value={formData.role} onChange={handleCreateChange} className="w-full px-3 py-2 border border-gray-300 rounded text-sm bg-white">
              <option value="ROLE_ADMIN">ROLE_ADMIN</option>
              <option value="ROLE_ENCARGADO">ROLE_ENCARGADO</option>
              <option value="ROLE_DOCENTE">ROLE_DOCENTE</option>
              <option value="ROLE_ALUMNO">ROLE_ALUMNO</option>
            </select>
          </div>
          <div className="flex items-end">
            <button type="submit" disabled={creating} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded text-sm disabled:opacity-50">{creating ? 'Guardando...' : 'Crear'}</button>
          </div>
        </form>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rol</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Activo</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading && users.length === 0 ? (
              <tr><td colSpan="5" className="px-6 py-4 text-center text-sm text-gray-500">Cargando...</td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan="5" className="px-6 py-4 text-center text-sm text-gray-500">No hay usuarios.</td></tr>
            ) : (
              users.map(user => {
                const isActive = user.active !== false && user.active !== 0
                return (
                  <tr key={user.id} className={!isActive ? 'bg-gray-50 text-gray-400' : ''}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{user.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.email}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                      <select value={user.role || 'ROLE_ALUMNO'} onChange={(e) => handleRoleChange(user.id, e.target.value)} className="px-2 py-1 border border-gray-300 rounded text-xs bg-white">
                        <option value="ROLE_ADMIN">ROLE_ADMIN</option>
                        <option value="ROLE_ENCARGADO">ROLE_ENCARGADO</option>
                        <option value="ROLE_DOCENTE">ROLE_DOCENTE</option>
                        <option value="ROLE_ALUMNO">ROLE_ALUMNO</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {isActive ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      {isActive && (
                        <button onClick={() => handleDeactivate(user.id)} className="text-red-600 hover:text-red-900 bg-red-50 hover:bg-red-100 px-3 py-1 rounded text-xs">Dar de baja</button>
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
