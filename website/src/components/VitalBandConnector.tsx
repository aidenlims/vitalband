import React, { useEffect, useState } from 'react';
import { useVitalBandConnection } from '../hooks/useVitalBandConnection';
import { VitalBandData } from '../types/bluetooth';
import { Bluetooth, Heart, Activity, AlertTriangle, CheckCircle, Loader, WifiOff, Wifi } from 'lucide-react';

interface VitalBandConnectorProps {
  onDataReceived: (data: VitalBandData) => void;
  onConnectionChange: (isConnected: boolean) => void;
  targetDeviceId: string;
}

export const VitalBandConnector: React.FC<VitalBandConnectorProps> = ({
  onDataReceived,
  onConnectionChange,
  targetDeviceId
}) => {
  const { connectionState, connect, disconnect, setDataCallback, setConnectionCallback } = useVitalBandConnection();
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected');

  useEffect(() => {
    setDataCallback(onDataReceived);
  }, [onDataReceived, setDataCallback]);

  useEffect(() => {
    setConnectionCallback((isConnected: boolean, deviceId?: string) => {
      setConnectionStatus(isConnected ? 'connected' : 'disconnected');
      onConnectionChange(isConnected);
    });
  }, [onConnectionChange, setConnectionCallback]);

  // Update local connection status based on connection state
  useEffect(() => {
    if (connectionState.isConnecting) {
      setConnectionStatus('connecting');
    } else if (connectionState.isConnected) {
      setConnectionStatus('connected');
    } else {
      setConnectionStatus('disconnected');
    }
  }, [connectionState.isConnecting, connectionState.isConnected]);

  const handleConnect = async () => {
    if (!targetDeviceId) {
      console.error('No target device ID specified');
      return;
    }
    
    console.log(`🔍 Attempting to connect to VitalBand: ${targetDeviceId}`);
    setConnectionStatus('connecting');
    
    const success = await connect(targetDeviceId);
    if (!success) {
      setConnectionStatus('disconnected');
    }
  };

  const handleDisconnect = async () => {
    setConnectionStatus('disconnected');
    await disconnect();
  };

  const formatVitalValue = (value: number, type: 'bpm' | 'spo2') => {
    if (value === -1) {
      return {
        display: 'No Signal',
        status: 'invalid',
        color: 'text-gray-500'
      };
    }
    
    if (type === 'bpm') {
      if (value > 120) return { display: value.toString(), status: 'critical', color: 'text-red-600' };
      if (value > 100) return { display: value.toString(), status: 'warning', color: 'text-orange-600' };
      if (value < 60) return { display: value.toString(), status: 'warning', color: 'text-orange-600' };
      return { display: value.toString(), status: 'normal', color: 'text-green-600' };
    } else {
      if (value < 90) return { display: `${value}%`, status: 'critical', color: 'text-red-600' };
      if (value < 95) return { display: `${value}%`, status: 'warning', color: 'text-orange-600' };
      return { display: `${value}%`, status: 'normal', color: 'text-green-600' };
    }
  };

  const formatFallStatus = (fall: number) => {
    if (fall === 1) return { text: 'FALL DETECTED', color: 'text-red-600', bg: 'bg-red-50 border-red-200' };
    if (fall === 0) return { text: 'Normal', color: 'text-green-600', bg: 'bg-green-50 border-green-200' };
    return { text: 'No Signal', color: 'text-gray-600', bg: 'bg-gray-50 border-gray-200' };
  };

  return (
    <div className="bg-blue-50 rounded-lg p-6 border border-blue-200">
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-md font-semibold text-blue-900 flex items-center space-x-2">
          <Bluetooth className="w-5 h-5" />
          <span>VitalBand Connection</span>
          <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-medium">
            Target: {targetDeviceId}
          </span>
        </h4>
        
        {/* Real-time Connection Status */}
        <div className="flex items-center space-x-3">
          <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-sm font-medium ${
            connectionStatus === 'connected' ? 'bg-green-100 text-green-800' :
            connectionStatus === 'connecting' ? 'bg-blue-100 text-blue-800' :
            'bg-red-100 text-red-800'
          }`}>
            {connectionStatus === 'connected' ? (
              <>
                <Wifi className="w-4 h-4" />
                <span>CONNECTED</span>
              </>
            ) : connectionStatus === 'connecting' ? (
              <>
                <Loader className="w-4 h-4 animate-spin" />
                <span>CONNECTING</span>
              </>
            ) : (
              <>
                <WifiOff className="w-4 h-4" />
                <span>DISCONNECTED</span>
              </>
            )}
          </div>
          
          {connectionStatus === 'connected' ? (
            <button
              onClick={handleDisconnect}
              className="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700 transition-colors"
            >
              Disconnect
            </button>
          ) : (
            <button
              onClick={handleConnect}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors flex items-center space-x-2"
              disabled={connectionStatus === 'connecting' || !targetDeviceId}
            >
              <Bluetooth className="w-4 h-4" />
              <span>{connectionStatus === 'connecting' ? 'Connecting...' : `Connect to ${targetDeviceId}`}</span>
            </button>
          )}
        </div>
      </div>

      {/* Connection Instructions */}
      {connectionStatus === 'disconnected' && targetDeviceId && (
        <div className="mb-4 p-4 bg-blue-100 rounded-lg border border-blue-200">
          <h5 className="font-medium text-blue-900 mb-2">Connection Instructions for {targetDeviceId}</h5>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• Ensure VitalBand {targetDeviceId} is powered on and in pairing mode</li>
            <li>• Keep the device within 3 feet of this computer</li>
            <li>• Click "Connect to {targetDeviceId}" and select ONLY the matching device</li>
            <li>• Do not select any other Bluetooth devices from the list</li>
          </ul>
        </div>
      )}

      {/* Error Display */}
      {connectionState.error && (
        <div className="mb-4 p-4 bg-red-50 rounded-lg border border-red-200">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5 text-red-600" />
            <span className="font-medium text-red-900">Connection Error</span>
          </div>
          <p className="text-sm text-red-700 mt-1">{connectionState.error}</p>
          <button
            onClick={handleConnect}
            className="mt-2 bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700 transition-colors"
            disabled={connectionStatus === 'connecting'}
          >
            Retry Connection
          </button>
        </div>
      )}

      {/* Real-time Vital Signs Display with -1 handling */}
      {connectionStatus === 'connected' && connectionState.lastData && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="flex items-center space-x-2 mb-2">
              <Activity className="w-5 h-5 text-blue-600" />
              <span className="font-medium text-gray-700">SpO₂</span>
            </div>
            <div className={`text-2xl font-bold ${formatVitalValue(connectionState.lastData.spo2, 'spo2').color}`}>
              {formatVitalValue(connectionState.lastData.spo2, 'spo2').display}
            </div>
            <div className="text-sm text-gray-500">Oxygen Saturation</div>
            {connectionState.lastData.spo2 === -1 && (
              <div className="text-xs text-red-500 mt-1">Sensor not detecting</div>
            )}
          </div>

          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="flex items-center space-x-2 mb-2">
              <Heart className="w-5 h-5 text-red-600" />
              <span className="font-medium text-gray-700">BPM</span>
            </div>
            <div className={`text-2xl font-bold ${formatVitalValue(connectionState.lastData.bpm, 'bpm').color}`}>
              {formatVitalValue(connectionState.lastData.bpm, 'bpm').display}
            </div>
            <div className="text-sm text-gray-500">Heart Rate</div>
            {connectionState.lastData.bpm === -1 && (
              <div className="text-xs text-red-500 mt-1">Sensor not detecting</div>
            )}
          </div>

          <div className={`rounded-lg p-4 border ${formatFallStatus(connectionState.lastData.fall).bg}`}>
            <div className="flex items-center space-x-2 mb-2">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              <span className="font-medium text-gray-700">Fall Detection</span>
            </div>
            <div className={`text-lg font-bold ${formatFallStatus(connectionState.lastData.fall).color}`}>
              {formatFallStatus(connectionState.lastData.fall).text}
            </div>
            <div className="text-sm text-gray-500">Safety Status</div>
          </div>
        </div>
      )}

      {/* Waiting for Data State */}
      {connectionStatus === 'connected' && !connectionState.lastData && (
        <div className="text-center py-6">
          <div className="flex items-center justify-center space-x-2 mb-2">
            <Loader className="w-5 h-5 text-blue-600 animate-spin" />
            <span className="text-blue-700 font-medium">Waiting for vital signs data...</span>
          </div>
          <p className="text-sm text-blue-600">
            Listening for data from VitalBand {targetDeviceId}
          </p>
        </div>
      )}
    </div>
  );
};