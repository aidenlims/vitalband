import { useState, useCallback, useRef, useEffect } from 'react';
import { BluetoothConnectionState, VitalBandData, VITALBAND_CONFIG } from '../types/bluetooth';

export const useVitalBandConnection = () => {
  const [connectionState, setConnectionState] = useState<BluetoothConnectionState>({
    isConnected: false,
    isConnecting: false,
    device: null,
    characteristic: null,
    error: null,
    lastData: null
  });

  const onDataReceived = useRef<((data: VitalBandData) => void) | null>(null);
  const onConnectionChange = useRef<((isConnected: boolean, deviceId?: string) => void) | null>(null);
  const connectionTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const heartbeatIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastDataTimeRef = useRef<number>(Date.now());

  const setDataCallback = useCallback((callback: (data: VitalBandData) => void) => {
    onDataReceived.current = callback;
  }, []);

  const setConnectionCallback = useCallback((callback: (isConnected: boolean, deviceId?: string) => void) => {
    onConnectionChange.current = callback;
  }, []);

  // Real-time connection monitoring
  useEffect(() => {
    if (connectionState.isConnected) {
      heartbeatIntervalRef.current = setInterval(() => {
        const timeSinceLastData = Date.now() - lastDataTimeRef.current;
        
        // If no data received for 10 seconds, consider device disconnected
        if (timeSinceLastData > 10000) {
          console.log('⚠️ VitalBand connection timeout - no data received for 10 seconds');
          handleDisconnection('Connection timeout - device not responding');
        }
      }, 3000); // Check every 3 seconds

      return () => {
        if (heartbeatIntervalRef.current) {
          clearInterval(heartbeatIntervalRef.current);
        }
      };
    }
  }, [connectionState.isConnected]);

  const handleDisconnection = useCallback((reason: string) => {
    const deviceId = connectionState.device?.name;
    
    console.log(`🔌 VitalBand ${deviceId} disconnected: ${reason}`);
    
    // Clear all timers
    if (connectionTimeoutRef.current) {
      clearTimeout(connectionTimeoutRef.current);
    }
    if (heartbeatIntervalRef.current) {
      clearInterval(heartbeatIntervalRef.current);
    }

    // Update connection state
    setConnectionState(prev => ({
      ...prev,
      isConnected: false,
      isConnecting: false,
      error: `Device disconnected: ${reason}`,
      lastData: null
    }));

    // Notify parent components
    if (onConnectionChange.current) {
      onConnectionChange.current(false, deviceId);
    }
  }, [connectionState.device]);

  const handleCharacteristicValueChanged = useCallback((event: Event) => {
    const target = event.target as BluetoothRemoteGATTCharacteristic;
    const text = new TextDecoder().decode(target.value);
    
    try {
      // Update last data timestamp
      lastDataTimeRef.current = Date.now();
      
      // Parse "spo2,bpm,fall" format
      const [spo2, bpm, fall] = text.trim().split(',').map(Number);
      
      if (Number.isFinite(spo2) && Number.isFinite(bpm) && Number.isFinite(fall)) {
        const vitalData: VitalBandData = { spo2, bpm, fall };
        
        setConnectionState(prev => ({
          ...prev,
          lastData: vitalData,
          error: null
        }));

        // Call the data callback if set
        if (onDataReceived.current) {
          onDataReceived.current(vitalData);
        }
      }
    } catch (error) {
      console.error('Error parsing VitalBand data:', error);
      setConnectionState(prev => ({
        ...prev,
        error: 'Failed to parse device data'
      }));
    }
  }, []);

  // Enhanced connect function with strict device filtering
  const connect = useCallback(async (targetDeviceId: string): Promise<boolean> => {
    if (!navigator.bluetooth) {
      setConnectionState(prev => ({
        ...prev,
        error: 'Web Bluetooth not supported in this browser'
      }));
      return false;
    }

    if (!targetDeviceId || !targetDeviceId.match(/^VB\d{3,4}$/i)) {
      setConnectionState(prev => ({
        ...prev,
        error: 'Invalid target device ID. Must be in format VB001, VB002, etc.'
      }));
      return false;
    }

    setConnectionState(prev => ({
      ...prev,
      isConnecting: true,
      error: null
    }));

    try {
      console.log(`🔍 Scanning for VitalBand device: ${targetDeviceId}`);
      
      // Request device with strict filtering for VitalBand devices only
      const requestOptions: RequestDeviceOptions = {
        filters: [
          {
            name: targetDeviceId,
            services: [VITALBAND_CONFIG.serviceUUID]
          }
        ],
        optionalServices: [VITALBAND_CONFIG.serviceUUID]
      };

      const device = await navigator.bluetooth.requestDevice(requestOptions);

      // Strict verification - only connect to exact target device
      if (device.name !== targetDeviceId) {
        throw new Error(`Device mismatch: Expected ${targetDeviceId} but selected ${device.name || 'unnamed device'}`);
      }

      console.log(`✅ Found target VitalBand device: ${device.name}`);

      // Add disconnection event listener
      device.addEventListener('gattserverdisconnected', () => {
        console.log('🔌 VitalBand GATT server disconnected');
        handleDisconnection('Device disconnected');
      });

      // Connect to GATT server with timeout
      const connectPromise = device.gatt?.connect();
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Connection timeout')), 10000);
      });

      const server = await Promise.race([connectPromise, timeoutPromise]) as BluetoothRemoteGATTServer;
      
      if (!server || !server.connected) {
        throw new Error('Failed to establish GATT connection');
      }

      console.log(`🔗 GATT server connected for ${device.name}`);

      // Get service and characteristic
      const service = await server.getPrimaryService(VITALBAND_CONFIG.serviceUUID);
      const characteristic = await service.getCharacteristic(VITALBAND_CONFIG.characteristicUUID);

      // Set up data listener
      characteristic.addEventListener('characteristicvaluechanged', handleCharacteristicValueChanged);

      // Start notifications
      await characteristic.startNotifications();
      console.log(`📡 Notifications started for ${device.name}`);

      // Initialize data timestamp
      lastDataTimeRef.current = Date.now();

      setConnectionState({
        isConnected: true,
        isConnecting: false,
        device,
        characteristic,
        error: null,
        lastData: null
      });

      // Notify parent components of successful connection
      if (onConnectionChange.current) {
        onConnectionChange.current(true, device.name);
      }

      console.log(`✅ VitalBand ${device.name} connected and ready for monitoring`);
      return true;

    } catch (error) {
      console.error('VitalBand connection error:', error);
      
      let errorMessage = 'Failed to connect to VitalBand';
      if (error instanceof Error) {
        if (error.name === 'NotFoundError') {
          errorMessage = `VitalBand ${targetDeviceId} not found. Please ensure the device is powered on, nearby, and not connected to another device.`;
        } else if (error.name === 'AbortError' || error.message.includes('User cancelled')) {
          errorMessage = 'Connection cancelled by user';
        } else if (error.name === 'SecurityError') {
          errorMessage = 'Bluetooth access denied. Please allow Bluetooth permissions.';
        } else if (error.message.includes('Connection timeout')) {
          errorMessage = `Connection to ${targetDeviceId} timed out. Please try again.`;
        } else if (error.message.includes('Device mismatch')) {
          errorMessage = error.message;
        } else {
          errorMessage = `Connection failed: ${error.message}`;
        }
      }

      setConnectionState(prev => ({
        ...prev,
        isConnecting: false,
        error: errorMessage
      }));

      return false;
    }
  }, [handleCharacteristicValueChanged, handleDisconnection]);

  const disconnect = useCallback(async () => {
    const deviceId = connectionState.device?.name;
    
    try {
      // Clear all timers
      if (connectionTimeoutRef.current) {
        clearTimeout(connectionTimeoutRef.current);
      }
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
      }

      if (connectionState.characteristic) {
        await connectionState.characteristic.stopNotifications();
        connectionState.characteristic.removeEventListener('characteristicvaluechanged', handleCharacteristicValueChanged);
      }

      if (connectionState.device?.gatt?.connected) {
        connectionState.device.gatt.disconnect();
      }

      setConnectionState({
        isConnected: false,
        isConnecting: false,
        device: null,
        characteristic: null,
        error: null,
        lastData: null
      });

      // Notify parent components
      if (onConnectionChange.current) {
        onConnectionChange.current(false, deviceId);
      }

      console.log(`🔌 VitalBand ${deviceId} disconnected manually`);
    } catch (error) {
      console.error('Error disconnecting VitalBand:', error);
    }
  }, [connectionState.characteristic, connectionState.device, handleCharacteristicValueChanged]);

  return {
    connectionState,
    connect,
    disconnect,
    setDataCallback,
    setConnectionCallback
  };
};