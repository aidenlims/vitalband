export interface VitalBandData {
  spo2: number;
  bpm: number;
  fall: number;
}

export interface BluetoothConnectionState {
  isConnected: boolean;
  isConnecting: boolean;
  device: BluetoothDevice | null;
  characteristic: BluetoothRemoteGATTCharacteristic | null;
  error: string | null;
  lastData: VitalBandData | null;
}

export const VITALBAND_CONFIG = {
  serviceUUID: '19b10000-e8f2-537e-4f6c-d104768a1214',
  characteristicUUID: '19b10001-e8f2-537e-4f6c-d104768a1214',
  deviceName: 'VB001'
};