import React, { useState } from 'react'
import Navbar from '../components/Navbar'
import UsersPanel from '../components/UsersPanel'
import ResourcesPanel from '../components/ResourcesPanel'
import ReportsPanel from '../components/ReportsPanel'

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('users')

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar roleTitle="Administrador" />
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8 space-y-6">
        
        {/* Navigation Tabs */}
        <div className="flex border-b border-gray-200 bg-white shadow rounded-t-lg px-6 pt-4 space-x-8">
          <button
            onClick={() => setActiveTab('users')}
            className={`pb-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'users' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
          >
            Usuarios
          </button>
          <button
            onClick={() => setActiveTab('resources')}
            className={`pb-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'resources' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
          >
            Recursos
          </button>
          <button
            onClick={() => setActiveTab('reports')}
            className={`pb-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'reports' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
          >
            Reportes
          </button>
        </div>

        {/* Tab Content */}
        <div>
          {activeTab === 'users' && <UsersPanel />}
          {activeTab === 'resources' && <ResourcesPanel />}
          {activeTab === 'reports' && <ReportsPanel />}
        </div>

      </main>
    </div>
  )
}

