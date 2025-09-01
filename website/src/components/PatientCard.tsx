import React from 'react';
import { Patient } from '../types/patient';
import { Heart, Activity, Clock, User, Zap, AlertTriangle, Edit, Trash2, Wifi, WifiOff, RefreshCw } from 'lucide-react';

interface PatientCardProps {
  patient: Patient;
  onBuzzAlert: (patientId: string) => void;
  onPriorityChange: (patientId: string, priority: Patient['priority']) => void;
  onEdit: (patient: Patient) => void;
  onRemove: (patientId: string) => void;
  onDisconnect: (patientId: string) => void;
  onViewDetails: (patient: Patient) => void;
  onReconnect: (patientId: string) => void;
  isCompact?: boolean;
  isDeviceConnected?: boolean;
  liveVitalSigns?: {
    heartRate: number;
    spO2: number;
    timestamp: Date;
    status: 'normal' | 'warning' | 'critical';
  } | null;
}

const priorityColors = {
  low: 'bg-green-100 text-green-800 border-green-200',
  medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  high: 'bg-orange-100 text-orange-800 border-orange-200',
  critical: 'bg-red-100 text-red-800 border-red-200'
};

const vitalStatusColors = {
  normal: 'text-green-600',
  warning: 'text-orange-600',
  critical: 'text-red-600'
};

// Helper function to format vital signs with -1 handling
const formatVitalValue = (value: number, type: 'bpm' | 'spo2') => {
  if (value === -1) {
    return {
      display: 'No Signal',
      color: 'text-gray-500',
      status: 'invalid'
    };
  }
  
  if (type === 'bpm') {
    if (value > 120) return { display: value.toString(), color: 'text-red-600', status: 'critical' };
    if (value > 100) return { display: value.toString(), color: 'text-orange-600', status: 'warning' };
    if (value < 60) return { display: value.toString(), color: 'text-orange-600', status: 'warning' };
    return { display: value.toString(), color: 'text-green-600', status: 'normal' };
  } else {
    if (value < 90) return { display: `${value}%`, color: 'text-red-600', status: 'critical' };
    if (value < 95) return { display: `${value}%`, color: 'text-orange-600', status: 'warning' };
    return { display: `${value}%`, color: 'text-green-600', status: 'normal' };
  }
};

export const PatientCard: React.FC<PatientCardProps> = ({
  patient,
  onBuzzAlert,
  onPriorityChange,
  onEdit,
  onRemove,
  onDisconnect,
  onViewDetails,
  onReconnect,
  isCompact = false,
  isDeviceConnected = false,
  liveVitalSigns
}) => {
  const formatWaitTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  // Use live vital signs if available and device is connected, otherwise use stored data
  const vitalsToDisplay = (isDeviceConnected && liveVitalSigns) ? liveVitalSigns : patient.vitalSigns;
  const showVitals = patient.deviceStatus === 'connected';
  
  // Format vital signs with proper -1 handling
  const heartRateDisplay = formatVitalValue(vitalsToDisplay.heartRate, 'bpm');
  const spO2Display = formatVitalValue(vitalsToDisplay.spO2, 'spo2');
  
  return (
    <div className={`bg-white rounded-lg shadow-md border-l-4 ${
      patient.priority === 'critical' ? 'border-red-500' :
      patient.priority === 'high' ? 'border-orange-500' :
      patient.priority === 'medium' ? 'border-yellow-500' : 'border-green-500'
    } ${isCompact ? 'p-4' : 'p-6'} transition-all duration-200 hover:shadow-lg`}>
      
      {/* Header */}
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center space-x-3">
          <button
            onClick={() => onViewDetails(patient)}
            className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center hover:bg-blue-200 transition-colors cursor-pointer"
            title="Click to view patient details"
          >
            <User className="w-5 h-5 text-blue-600" />
          </button>
          <div>
            <button
              onClick={() => onViewDetails(patient)}
              className="font-semibold text-gray-900 hover:text-blue-600 transition-colors cursor-pointer text-left"
              title="Click to view patient details"
            >
              {patient.name}
            </button>
            <p className="text-sm text-gray-500">
              {patient.age}y • {patient.gender} • {patient.wristbandId}
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className={`px-2 py-1 rounded-full text-xs font-medium border ${priorityColors[patient.priority]}`}>
            {patient.priority.toUpperCase()}
          </span>
          {patient.vitalSigns.status !== 'normal' && (
            <AlertTriangle className={`w-4 h-4 ${vitalStatusColors[patient.vitalSigns.status]}`} />
          )}
        </div>
      </div>

      {/* Vital Signs or Disconnection Status */}
      {showVitals ? (
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="flex items-center space-x-2">
            <Heart className={`w-4 h-4 ${heartRateDisplay.color}`} />
            <div>
              <div className="flex items-center space-x-1">
                <p className={`font-medium ${heartRateDisplay.color}`}>
                  {heartRateDisplay.display} {heartRateDisplay.display !== 'No Signal' ? 'BPM' : ''}
                </p>
                {isDeviceConnected && liveVitalSigns && (
                  <span className="bg-green-100 text-green-800 px-1 py-0.5 rounded text-xs font-medium">
                    LIVE
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500">Heart Rate</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <Activity className={`w-4 h-4 ${spO2Display.color}`} />
            <div>
              <div className="flex items-center space-x-1">
                <p className={`font-medium ${spO2Display.color}`}>
                  {spO2Display.display}
                </p>
                {isDeviceConnected && liveVitalSigns && (
                  <span className="bg-green-100 text-green-800 px-1 py-0.5 rounded text-xs font-medium">
                    LIVE
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500">SpO2</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="mb-4 p-3 bg-red-50 rounded-lg border border-red-200">
          <div className="flex items-center space-x-2">
            <WifiOff className="w-4 h-4 text-red-600" />
            <span className="font-medium text-red-900">VitalBand {patient.wristbandId} Disconnected</span>
          </div>
          <p className="text-sm text-red-700 mt-1">
            Device is offline - no vital signs monitoring active
          </p>
          {patient.disconnectionTime && (
            <p className="text-xs text-red-600 mt-1">
              Disconnected: {patient.disconnectionTime.toLocaleTimeString()}
            </p>
          )}
        </div>
      )}

      {/* Wait Time */}
      <div className="flex items-center space-x-2 mb-4">
        <Clock className="w-4 h-4 text-gray-500" />
        <span className="text-sm text-gray-600">
          Waiting: {formatWaitTime(patient.waitTime)}
        </span>
        <span className="text-xs text-gray-400">
          • Arrived {patient.arrivalTime.toLocaleTimeString()}
        </span>
      </div>

      {/* Actions */}
      <div className="space-y-2">
        {/* Primary Actions Row */}
        <div className="flex space-x-2">
          {patient.deviceStatus === 'connected' ? (
            <button
              onClick={() => onBuzzAlert(patient.id)}
              className="flex-1 bg-blue-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors flex items-center justify-center space-x-1"
            >
              <Zap className="w-4 h-4" />
              <span>Buzz Alert</span>
            </button>
          ) : patient.deviceStatus === 'connecting' ? (
            <button
              disabled
              className="flex-1 bg-gray-400 text-white px-3 py-2 rounded-md text-sm font-medium cursor-not-allowed flex items-center justify-center space-x-1"
            >
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Connecting...</span>
            </button>
          ) : (
            <button
              onClick={() => onReconnect(patient.id)}
              className="flex-1 bg-green-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-green-700 transition-colors flex items-center justify-center space-x-1"
              title={`Reconnect to VitalBand ${patient.wristbandId}`}
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reconnect Band</span>
            </button>
          )}
          
          <select
            value={patient.priority}
            onChange={(e) => onPriorityChange(patient.id, e.target.value as Patient['priority'])}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>

        {/* Management Actions Row */}
        <div className="flex space-x-2">
          <button
            onClick={() => onEdit(patient)}
            className="flex-1 bg-gray-100 text-gray-700 px-3 py-2 rounded-md text-sm font-medium hover:bg-gray-200 transition-colors flex items-center justify-center space-x-1"
          >
            <Edit className="w-4 h-4" />
            <span>Edit</span>
          </button>
          
          {patient.deviceStatus === 'connected' && (
            <button
              onClick={() => onDisconnect(patient.id)}
              className="flex-1 bg-amber-100 text-amber-700 px-3 py-2 rounded-md text-sm font-medium hover:bg-amber-200 transition-colors flex items-center justify-center space-x-1"
            >
              <WifiOff className="w-4 h-4" />
              <span>Disconnect</span>
            </button>
          )}
          
          <button
            onClick={() => onRemove(patient.id)}
            className="flex-1 bg-red-100 text-red-700 px-3 py-2 rounded-md text-sm font-medium hover:bg-red-200 transition-colors flex items-center justify-center space-x-1"
          >
            <Trash2 className="w-4 h-4" />
            <span>Remove</span>
          </button>
        </div>
      </div>
    </div>
  );
};