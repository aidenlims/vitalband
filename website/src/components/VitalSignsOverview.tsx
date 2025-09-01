import React from 'react';
import { Patient } from '../types/patient';
import { Heart, Activity, TrendingUp, TrendingDown } from 'lucide-react';

interface VitalSignsOverviewProps {
  patients: Patient[];
}

export const VitalSignsOverview: React.FC<VitalSignsOverviewProps> = ({ patients }) => {
  // Calculate vital signs statistics
  const vitalStats = patients.reduce((acc, patient) => {
    acc.totalHeartRate += patient.vitalSigns.heartRate;
    acc.totalSpO2 += patient.vitalSigns.spO2;
    acc.normalCount += patient.vitalSigns.status === 'normal' ? 1 : 0;
    acc.warningCount += patient.vitalSigns.status === 'warning' ? 1 : 0;
    acc.criticalCount += patient.vitalSigns.status === 'critical' ? 1 : 0;
    return acc;
  }, {
    totalHeartRate: 0,
    totalSpO2: 0,
    normalCount: 0,
    warningCount: 0,
    criticalCount: 0
  });

  const patientsByStatus = {
    normal: patients.filter(p => p.vitalSigns.status === 'normal'),
    warning: patients.filter(p => p.vitalSigns.status === 'warning'),
    critical: patients.filter(p => p.vitalSigns.status === 'critical')
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
          <Activity className="w-5 h-5 text-blue-600" />
          <span>Vital Signs Overview</span>
        </h3>
      </div>

      <div className="p-6">
        {/* Summary Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="bg-green-50 rounded-lg p-4 border border-green-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-600 text-sm font-medium">Normal</p>
                <p className="text-xl font-bold text-green-900">{vitalStats.normalCount}</p>
              </div>
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
          </div>

          <div className="bg-red-50 rounded-lg p-4 border border-red-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-red-600 text-sm font-medium">Abnormal</p>
                <p className="text-xl font-bold text-red-900">{vitalStats.warningCount + vitalStats.criticalCount}</p>
              </div>
              <TrendingDown className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </div>

        {/* Status Distribution */}
        <div className="space-y-4">
          <h4 className="font-medium text-gray-900">Patient Status Distribution</h4>
          
          {/* Normal Status */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span className="text-sm font-medium text-gray-700">Normal ({vitalStats.normalCount})</span>
            </div>
            <div className="flex-1 mx-4 bg-gray-200 rounded-full h-2">
              <div 
                className="bg-green-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${patients.length > 0 ? (vitalStats.normalCount / patients.length) * 100 : 0}%` }}
              ></div>
            </div>
            <span className="text-sm text-gray-500">
              {patients.length > 0 ? Math.round((vitalStats.normalCount / patients.length) * 100) : 0}%
            </span>
          </div>

          {/* Warning Status */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 bg-amber-500 rounded-full"></div>
              <span className="text-sm font-medium text-gray-700">Warning ({vitalStats.warningCount})</span>
            </div>
            <div className="flex-1 mx-4 bg-gray-200 rounded-full h-2">
              <div 
                className="bg-amber-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${patients.length > 0 ? (vitalStats.warningCount / patients.length) * 100 : 0}%` }}
              ></div>
            </div>
            <span className="text-sm text-gray-500">
              {patients.length > 0 ? Math.round((vitalStats.warningCount / patients.length) * 100) : 0}%
            </span>
          </div>

          {/* Critical Status */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <span className="text-sm font-medium text-gray-700">Critical ({vitalStats.criticalCount})</span>
            </div>
            <div className="flex-1 mx-4 bg-gray-200 rounded-full h-2">
              <div 
                className="bg-red-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${patients.length > 0 ? (vitalStats.criticalCount / patients.length) * 100 : 0}%` }}
              ></div>
            </div>
            <span className="text-sm text-gray-500">
              {patients.length > 0 ? Math.round((vitalStats.criticalCount / patients.length) * 100) : 0}%
            </span>
          </div>
        </div>

        {/* Recent Critical Patients */}
        {patientsByStatus.critical.length > 0 && (
          <div className="mt-6 pt-6 border-t border-gray-200">
            <h4 className="font-medium text-gray-900 mb-3">Critical Patients Requiring Immediate Attention</h4>
            <div className="space-y-2">
              {patientsByStatus.critical.slice(0, 3).map((patient) => (
                <div key={patient.id} className="flex items-center justify-between bg-red-50 rounded-lg p-3 border border-red-200">
                  <div className="flex items-center space-x-3">
                    <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                    <span className="font-medium text-red-900">{patient.name}</span>
                    <span className="text-sm text-red-700">({patient.wristbandId})</span>
                  </div>
                  <div className="text-sm text-red-700">
                    {patient.vitalSigns.heartRate} BPM • {patient.vitalSigns.spO2}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};