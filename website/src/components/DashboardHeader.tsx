import React from 'react';
import { Activity, Users, AlertTriangle, Clock, Search, Filter } from 'lucide-react';

interface DashboardStats {
  totalPatients: number;
  criticalAlerts: number;
  averageWaitTime: number;
}

interface DashboardHeaderProps {
  stats: DashboardStats;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  filterBy: string;
  onFilterChange: (filter: string) => void;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  stats,
  searchQuery,
  onSearchChange,
  filterBy,
  onFilterChange
}) => {
  return (
    <div className="bg-white shadow-sm border-b border-gray-200">
      <div className="px-6 py-4">
        {/* Main header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center space-x-2">
              <Activity className="w-8 h-8 text-blue-600" />
              <span>VitalBand Dashboard</span>
            </h1>
            <p className="text-gray-600 mt-1">Real-time patient monitoring system</p>
          </div>
          
          <div className="text-right">
            <div className="text-sm text-gray-500">Last updated</div>
            <div className="font-medium">{new Date().toLocaleTimeString()}</div>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-600 text-sm font-medium">Total Patients</p>
                <p className="text-2xl font-bold text-blue-900">{stats.totalPatients}</p>
              </div>
              <Users className="w-8 h-8 text-blue-600" />
            </div>
          </div>

          <div className="bg-red-50 rounded-lg p-4 border border-red-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-red-600 text-sm font-medium">Critical Alerts</p>
                <p className="text-2xl font-bold text-red-900">{stats.criticalAlerts}</p>
              </div>
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>
          </div>

          <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-amber-600 text-sm font-medium">Avg Wait Time</p>
                <p className="text-2xl font-bold text-amber-900">{stats.averageWaitTime}m</p>
              </div>
              <Clock className="w-8 h-8 text-amber-600" />
            </div>
          </div>
        </div>

        {/* Search and filters */}
        <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search patients by name, ID, or wristband..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          
          <div className="flex items-center space-x-2">
            <Filter className="w-5 h-5 text-gray-400" />
            <select
              value={filterBy}
              onChange={(e) => onFilterChange(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Patients</option>
              <option value="critical">Critical Priority</option>
              <option value="high">High Priority</option>
              <option value="alerts">With Alerts</option>
              <option value="waiting">Long Wait Time</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};