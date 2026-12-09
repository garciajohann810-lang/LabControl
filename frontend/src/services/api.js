const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('token')
  
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const config = {
    ...options,
    headers
  }

  if (config.body && typeof config.body === 'object' && !(config.body instanceof FormData)) {
    config.body = JSON.stringify(config.body)
  }

  let response
  try {
    response = await fetch(`${API_BASE}${endpoint}`, config)
  } catch (networkError) {
    throw new Error('Error de conexión con el servidor')
  }

  if (response.status === 401) {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    if (window.location.pathname !== '/login') {
      window.location.href = '/login'
    }
    const errData = await response.json().catch(() => ({}))
    const error = new Error(errData.message || errData.error || 'No autorizado')
    error.errors = errData.errors
    throw error
  }

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}))
    const error = new Error(errData.message || errData.error || `Error del servidor (${response.status})`)
    error.errors = errData.errors
    throw error
  }

  if (response.status === 204) {
    return null
  }

  return response.json()
}

export function formatZodErrors(errorsObj) {
  if (!errorsObj) return ''
  if (Array.isArray(errorsObj)) {
    return errorsObj.map(e => `${e.path?.join('.') || 'campo'}: ${e.message}`).join(', ')
  }
  const messages = []
  function traverse(obj, path = '') {
    if (!obj) return
    if (Array.isArray(obj._errors) && obj._errors.length > 0) {
      messages.push(`${path || 'General'}: ${obj._errors.join(', ')}`)
    }
    for (const [key, val] of Object.entries(obj)) {
      if (key !== '_errors' && typeof val === 'object' && val !== null) {
        traverse(val, path ? `${path}.${key}` : key)
      }
    }
  }
  traverse(errorsObj)
  return messages.length > 0 ? messages.join(' | ') : ''
}

const API = {
  get: (endpoint, options) => request(endpoint, { ...options, method: 'GET' }),
  post: (endpoint, body, options) => request(endpoint, { ...options, method: 'POST', body }),
  put: (endpoint, body, options) => request(endpoint, { ...options, method: 'PUT', body }),
  patch: (endpoint, body, options) => request(endpoint, { ...options, method: 'PATCH', body }),
  delete: (endpoint, options) => request(endpoint, { ...options, method: 'DELETE' })
}

export default API
