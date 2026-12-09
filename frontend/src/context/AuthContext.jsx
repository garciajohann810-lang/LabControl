import React, { createContext, useContext, useState, useEffect } from 'react'
import API from '../services/api'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user')
    return saved ? JSON.parse(saved) : null
  })
  const [token, setToken] = useState(() => localStorage.getItem('token'))
  const [loading, setLoading] = useState(false)

  const login = async (email, password) => {
    try {
      const response = await API.post('/auth/login', { email, password })
      const jwtToken = response.token || response.data?.token
      let userData = response.user || response.data?.user
      if (!userData && jwtToken) {
        try {
          const base64Url = jwtToken.split('.')[1]
          const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
          const jsonPayload = decodeURIComponent(atob(base64).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''))
          const decoded = JSON.parse(jsonPayload)
          userData = {
            id: decoded.userId,
            email: decoded.email,
            role: decoded.role,
            name: decoded.name
          }
        } catch (e) {
          console.error('Error decoding JWT', e)
        }
      }
      localStorage.setItem('token', jwtToken)
      localStorage.setItem('user', JSON.stringify(userData))
      setToken(jwtToken)
      setUser(userData)
      return { success: true, user: userData }
    } catch (err) {
      return { 
        success: false, 
        message: err.message || 'Error al iniciar sesión' 
      }
    }
  }

  const register = async (name, email, password, role) => {
    try {
      const response = await API.post('/auth/register', { name, email, password, role })
      return { success: true, data: response }
    } catch (err) {
      return { 
        success: false, 
        message: err.message || 'Error al registrarse' 
      }
    }
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setToken(null)
    setUser(null)
    window.location.href = '/login'
  }

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
