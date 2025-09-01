import React from 'react';
import { Patient } from '../types/patient';
import { PatientCard } from './PatientCard';
import { Users, Clock, TrendingUp } from 'lucide-react';

interface PatientQueueProps {
  patients: Patient[];
  onBuzzAlert: (patientId: string) => void;
  onPriorityChange: (patientId: string, priority: Patient['priority']) => void;
  onEditPatient: (patient: Patient) => void;
  onRemovePatient: (patientId: string) => void;
  onDisconnectPatient: (patientId: string) => void;
  onViewPatientDetails: (patient: Patient) => void;
  onReconnectPatient: (patientId: string) => void;
  getDeviceData: (wristbandId: string) => any;
  isDeviceConnected: (wristbandId: string) => boolean;
  title: string;
  emptyMessage?: string;
}

export const PatientQueue: React.FC<PatientQueueProps> = ({
  patients,
  onBuzzAlert,
  onPriorityChange,
  onEditPatient,
  onRemovePatient,
  onDisconnectPatient,
  onViewPatientDetails,
  onReconnectPatient,
  getDeviceData,
  isDeviceConnected,
  title,
  emptyMessage = "No patients in this queue"
}) => {
  const averageWaitTime = patients.length > 0 
    ? Math.round(patients.reduce((sum, p) => sum + p.waitTime, 0) / patients.length)
    : 0;

  const criticalCount = patients.filter(p => p.priority === 'critical').length;
  const alertCount = patients.filter(p => p.vitalSigns.status !== 'normal').length;
  const disconnectedCount = patients.filter(p => p.deviceStatus === 'disconnected').length;

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Queue Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
            <Users className="w-5 h-5 text-blue-600" />
            <span>{title}</span>
            <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-full text-sm">
              {patients.length}
            </span>
          </h3>
          
          <div className="flex items-center space-x-4 text-sm text-gray-600">
            {criticalCount > 0 && (
              <div className="flex items-center space-x-1 text-red-600">
                <TrendingUp className="w-4 h-4" />
                <span>{criticalCount} Critical</span>
              </div>
            )}
            {alertCount > 0 && (
              <div className="flex items-center space-x-1 text-amber-600">
                <span>{alertCount} Alerts</span>
              </div>
            )}
            {disconnectedCount > 0 && (
              <div className="flex items-center space-x-1 text-red-600">
                <span>{disconnectedCount} Offline</span>
              </div>
            )}
            <div className="flex items-center space-x-1">
              <Clock className="w-4 h-4" />
              <span>Avg: {averageWaitTime}m</span>
            </div>
          </div>
        </div>
      </div>

      {/* Queue Content */}
      <div className="p-6">
        {patients.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Users className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>{emptyMessage}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {patients
              .sort((a, b) => {
                // Sort by priority first, then by wait time
                const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
                if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
                  return priorityOrder[b.priority] - priorityOrder[a.priority];
                }
                return b.waitTime - a.waitTime;
              })
              .map((patient) => {
                const deviceData = getDeviceData(patient.wristbandId);
                const deviceConnected = isDeviceConnected(patient.wristbandId);
                const liveVitalSigns = deviceConnected && deviceData ? {
                  heartRate: deviceData.bpm,
                  spO2: deviceData.spo2,
                  timestamp: new Date(),
                  status: determineVitalStatus(deviceData.bpm, deviceData.spo2)
                } : null;

                return <PatientCard
                  key={patient.id}
                  patient={patient}
                  onBuzzAlert={onBuzzAlert}
                  onPriorityChange={onPriorityChange}
                  onEdit={onEditPatient}
                  onRemove={onRemovePatient}
                  onDisconnect={onDisconnectPatient}
                  onReconnect={onReconnectPatient}
                  onViewDetails={onViewPatientDetails}
                  isDeviceConnected={deviceConnected}
                  liveVitalSigns={liveVitalSigns}
                  isCompact={patients.length > 6}
                />;
              })}
          </div>
        )}
      </div>
    </div>
  );

  function determineVitalStatus(heartRate: number, spO2: number): 'normal' | 'warning' | 'critical' {
    if (heartRate > 120 || spO2 < 90) return 'critical';
    if (heartRate > 100 || spO2 < 95) return 'warning';
    return 'normal';
  }
};