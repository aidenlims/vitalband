import React, { useState, useEffect } from 'react';
import { Patient } from '../types/patient';
import { X, User, Heart, Activity, Clock, AlertTriangle, Calendar, FileText, Bluetooth, Wifi, WifiOff, RefreshCw } from 'lucide-react';

interface PatientDetailsModalProps {
  patient: Patient | null;
  isOpen: boolean;
  onClose: () => void;
  onReconnect: (patientId: string) => void;
  liveVitalSigns?: {
    heartRate: number;
    spO2: number;
    timestamp: Date;
    status: 'normal' | 'warning' | 'critical';
  } | null;
  isDeviceConnected: boolean;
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

const vitalStatusBg = {
  normal: 'bg-green-50 border-green-200',
  warning: 'bg-orange-50 border-orange-200',
  critical: 'bg-red-50 border-red-200'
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

export const PatientDetailsModal: React.FC<PatientDetailsModalProps> = ({
  patient,
  isOpen,
  onClose,
  onReconnect,
  liveVitalSigns,
  isDeviceConnected
}) => {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  if (!isOpen || !patient) return null;

  const formatWaitTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const vitalsToDisplay = liveVitalSigns || patient.vitalSigns;
  const isLiveData = !!liveVitalSigns && isDeviceConnected;
  const showVitals = patient.deviceStatus === 'connected';
  
  // Format vital signs with -1 handling
  const heartRateDisplay = formatVitalValue(vitalsToDisplay.heartRate, 'bpm');
  const spO2Display = formatVitalValue(vitalsToDisplay.spO2, 'spo2');

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <User className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900">{patient.name}</h2>
              <p className="text-gray-600">Patient Details & Live Monitoring</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6">
          {/* Patient Information Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Basic Information */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
                <User className="w-5 h-5 text-blue-600" />
                <span>Patient Information</span>
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Name:</span>
                  <span className="font-medium text-gray-900">{patient.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Age:</span>
                  <span className="font-medium text-gray-900">{patient.age} years</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Gender:</span>
                  <span className="font-medium text-gray-900 capitalize">{patient.gender}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Wristband ID:</span>
                  <span className="font-medium text-gray-900">{patient.wristbandId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Priority:</span>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium border ${priorityColors[patient.priority]}`}>
                    {patient.priority.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>

            {/* Timing Information */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
                <Clock className="w-5 h-5 text-blue-600" />
                <span>Timing Information</span>
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Arrival Time:</span>
                  <span className="font-medium text-gray-900">
                    {patient.arrivalTime.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Wait Time:</span>
                  <span className="font-medium text-gray-900">{formatWaitTime(patient.waitTime)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Last Update:</span>
                  <span className="font-medium text-gray-900">
                    {patient.lastUpdate.toLocaleTimeString()}
                  </span>
                </div>
                {patient.lastConnectionTime && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Last Connected:</span>
                    <span className="font-medium text-gray-900">
                      {patient.lastConnectionTime.toLocaleString()}
                    </span>
                  </div>
                )}
                {patient.disconnectionTime && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Disconnected:</span>
                    <span className="font-medium text-red-700">
                      {patient.disconnectionTime.toLocaleString()}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-600">Current Time:</span>
                  <span className="font-medium text-gray-900">
                    {currentTime.toLocaleTimeString()}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Vital Signs or Disconnection Status */}
          {showVitals ? (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
                  <Activity className="w-5 h-5 text-blue-600" />
                  <span>Vital Signs Monitoring</span>
                </h3>
                <div className="flex items-center space-x-2">
                  {isDeviceConnected ? (
                    <div className="flex items-center space-x-2">
                      <Wifi className="w-4 h-4 text-green-600" />
                      <span className="text-sm font-medium text-green-700">Live Data</span>
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-2">
                      <WifiOff className="w-4 h-4 text-gray-500" />
                      <span className="text-sm font-medium text-gray-500">Last Known Data</span>
                    </div>
                  )}
                </div>
              </div>

              <div className={`rounded-lg p-6 border-2 ${vitalStatusBg[vitalsToDisplay.status]}`}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Heart Rate */}
                  <div className="bg-white rounded-lg p-4 shadow-sm">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <Heart className={`w-5 h-5 ${heartRateDisplay.color}`} />
                        <span className="font-medium text-gray-700">Heart Rate</span>
                      </div>
                      {isLiveData && (
                        <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">
                          LIVE
                        </span>
                      )}
                    </div>
                    <div className={`text-3xl font-bold ${heartRateDisplay.color}`}>
                      {heartRateDisplay.display}
                    </div>
                    <div className="text-sm text-gray-500">
                      {heartRateDisplay.display !== 'No Signal' ? 'BPM' : 'Heart Rate Sensor'}
                    </div>
                    <div className="mt-2 text-xs text-gray-400">
                      {heartRateDisplay.display !== 'No Signal' ? 'Normal range: 60-100 BPM' : 'Check sensor placement'}
                    </div>
                  </div>

                  {/* SpO2 */}
                  <div className="bg-white rounded-lg p-4 shadow-sm">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <Activity className={`w-5 h-5 ${spO2Display.color}`} />
                        <span className="font-medium text-gray-700">Oxygen Saturation</span>
                      </div>
                      {isLiveData && (
                        <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">
                          LIVE
                        </span>
                      )}
                    </div>
                    <div className={`text-3xl font-bold ${spO2Display.color}`}>
                      {spO2Display.display}
                    </div>
                    <div className="text-sm text-gray-500">
                      {spO2Display.display !== 'No Signal' ? 'SpO₂' : 'Oxygen Sensor'}
                    </div>
                    <div className="mt-2 text-xs text-gray-400">
                      {spO2Display.display !== 'No Signal' ? 'Normal range: 95-100%' : 'Check sensor placement'}
                    </div>
                  </div>
                </div>

                {/* Vital Signs Status */}
                <div className="mt-4 p-3 bg-white rounded-lg">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <AlertTriangle className={`w-4 h-4 ${
                        heartRateDisplay.status === 'invalid' || spO2Display.status === 'invalid' ? 'text-gray-500' :
                        vitalStatusColors[vitalsToDisplay.status]
                      }`} />
                      <span className="font-medium text-gray-700">Status:</span>
                      <span className={`font-semibold capitalize ${
                        heartRateDisplay.status === 'invalid' || spO2Display.status === 'invalid' ? 'text-gray-500' :
                        vitalStatusColors[vitalsToDisplay.status]
                      }`}>
                        {heartRateDisplay.status === 'invalid' || spO2Display.status === 'invalid' ? 'Invalid Reading' : vitalsToDisplay.status}
                      </span>
                    </div>
                    <div className="text-sm text-gray-500">
                      Last reading: {vitalsToDisplay.timestamp.toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
                  <Activity className="w-5 h-5 text-blue-600" />
                  <span>Vital Signs Monitoring</span>
                </h3>
              </div>

              <div className="bg-red-50 rounded-lg p-6 border-2 border-red-200">
                <div className="text-center">
                  <WifiOff className="w-12 h-12 mx-auto mb-4 text-red-600" />
                  <h4 className="text-lg font-semibold text-red-900 mb-2">VitalBand Disconnected</h4>
                  <p className="text-red-700 mb-4">
                    No vital signs data available - device is offline
                  </p>
                  {patient.disconnectionTime && (
                    <p className="text-sm text-red-600 mb-4">
                      Disconnected at: {patient.disconnectionTime.toLocaleString()}
                    </p>
                  )}
                  <button
                    onClick={() => onReconnect(patient.id)}
                    className="bg-green-600 text-white px-6 py-3 rounded-md hover:bg-green-700 transition-colors flex items-center space-x-2 mx-auto"
                    disabled={patient.deviceStatus === 'connecting'}
                  >
                    {patient.deviceStatus === 'connecting' ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Reconnecting...</span>
                      </>
                    ) : (
                      <>
                        <RefreshCw className="w-4 h-4" />
                        <span>Reconnect Band {patient.wristbandId}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Device Connection Status */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
              <Bluetooth className="w-5 h-5 text-blue-600" />
              <span>Device Connection</span>
            </h3>
            <div className={`rounded-lg p-4 border ${
              patient.deviceStatus === 'connected' ? 'bg-green-50 border-green-200' :
              patient.deviceStatus === 'connecting' ? 'bg-blue-50 border-blue-200' :
              'bg-red-50 border-red-200'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  {patient.deviceStatus === 'connected' ? (
                    <Wifi className="w-5 h-5 text-green-600" />
                  ) : patient.deviceStatus === 'connecting' ? (
                    <RefreshCw className="w-5 h-5 text-blue-600 animate-spin" />
                  ) : (
                    <WifiOff className="w-5 h-5 text-red-600" />
                  )}
                  <div>
                    <p className={`font-medium ${
                      patient.deviceStatus === 'connected' ? 'text-green-900' :
                      patient.deviceStatus === 'connecting' ? 'text-blue-900' :
                      'text-red-900'
                    }`}>
                      VitalBand {patient.wristbandId}
                    </p>
                    <p className={`text-sm ${
                      patient.deviceStatus === 'connected' ? 'text-green-700' :
                      patient.deviceStatus === 'connecting' ? 'text-blue-700' :
                      'text-red-700'
                    }`}>
                      {patient.deviceStatus === 'connected' ? 'Connected - Streaming live data' :
                       patient.deviceStatus === 'connecting' ? 'Attempting to reconnect...' :
                       'Disconnected - No vital signs data'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                    patient.deviceStatus === 'connected' ? 'bg-green-100 text-green-800' :
                    patient.deviceStatus === 'connecting' ? 'bg-blue-100 text-blue-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {patient.deviceStatus === 'connected' ? 'ONLINE' :
                     patient.deviceStatus === 'connecting' ? 'CONNECTING' :
                     'OFFLINE'}
                  </div>
                  {patient.deviceStatus === 'disconnected' && (
                    <button
                      onClick={() => onReconnect(patient.id)}
                      className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors flex items-center space-x-2"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>Reconnect Band {patient.wristbandId}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Notes Section */}
          {patient.notes && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
                <FileText className="w-5 h-5 text-blue-600" />
                <span>Notes</span>
              </h3>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-gray-700">{patient.notes}</p>
              </div>
            </div>
          )}

          {/* Communication History */}
          {patient.communicationHistory.length > 0 && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
                <Calendar className="w-5 h-5 text-blue-600" />
                <span>Recent Activity</span>
              </h3>
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="space-y-2">
                  {patient.communicationHistory.slice(-5).reverse().map((event) => (
                    <div key={event.id} className="flex items-center justify-between py-2 border-b border-gray-200 last:border-b-0">
                      <div className="flex items-center space-x-2">
                        <div className={`w-2 h-2 rounded-full ${
                          event.type === 'buzz' ? 'bg-blue-500' :
                          event.type === 'alert' ? 'bg-red-500' : 'bg-gray-500'
                        }`}></div>
                        <span className="text-sm text-gray-700 capitalize">{event.type}</span>
                        {event.message && (
                          <span className="text-sm text-gray-600">- {event.message}</span>
                        )}
                      </div>
                      <span className="text-xs text-gray-500">
                        {event.timestamp.toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Vital Signs Trend (Mock visualization) */}
          {showVitals && (
            <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
              <Activity className="w-5 h-5 text-blue-600" />
              <span>Vital Signs Trend</span>
            </h3>
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Heart Rate Trend */}
                <div className="bg-white rounded-lg p-4">
                  <h4 className="font-medium text-gray-700 mb-2">Heart Rate Trend</h4>
                  <div className="h-24 bg-gradient-to-r from-blue-100 to-blue-50 rounded flex items-end justify-center">
                    <div className="text-center">
                      <div className={`text-2xl font-bold ${vitalStatusColors[vitalsToDisplay.status]}`}>
                        {vitalsToDisplay.heartRate}
                      </div>
                      <div className="text-xs text-gray-500">Current BPM</div>
                    </div>
                  </div>
                </div>

                {/* SpO2 Trend */}
                <div className="bg-white rounded-lg p-4">
                  <h4 className="font-medium text-gray-700 mb-2">SpO₂ Trend</h4>
                  <div className="h-24 bg-gradient-to-r from-green-100 to-green-50 rounded flex items-end justify-center">
                    <div className="text-center">
                      <div className={`text-2xl font-bold ${vitalStatusColors[vitalsToDisplay.status]}`}>
                        {vitalsToDisplay.spO2}%
                      </div>
                      <div className="text-xs text-gray-500">Current SpO₂</div>
                    </div>
                  </div>
                </div>
              </div>
              
              {isLiveData && (
                <div className="mt-4 p-3 bg-green-100 rounded-lg border border-green-200">
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-sm font-medium text-green-800">
                      Real-time data streaming from VitalBand {patient.wristbandId}
                    </span>
                  </div>
                  <p className="text-xs text-green-700 mt-1">
                    Data updates every few seconds automatically
                  </p>
                </div>
              )}
            </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
          <div className="flex justify-between items-center">
            <div className="text-sm text-gray-500">
              Patient ID: {patient.id} • Last updated: {patient.lastUpdate.toLocaleString()}
            </div>
            <button
              onClick={onClose}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};