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
      const { token: jwtToken, user: userData } = response.data
      localStorage.setItem('token', jwtToken)
      localStorage.setItem('user', JSON.stringify(userData))
      setToken(jwtToken)
      setUser(userData)
      return { success: true, user: userData }
    } catch (err) {
      return { 
        success: false, 
        message: err.response?.data?.error || err.response?.data?.message || 'Error al iniciar sesión' 
      }
    }
  }

  const register = async (name, email, password, role) => {
    try {
      const response = await API.post('/auth/register', { name, email, password, role })
      return { success: true, data: response.data }
    } catch (err) {
      return { 
        success: false, 
        message: err.response?.data?.error || err.response?.data?.message || 'Error al registrarse' 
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
