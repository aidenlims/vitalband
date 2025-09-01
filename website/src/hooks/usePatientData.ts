import { useState, useEffect, useCallback } from 'react';
import { Patient, Alert } from '../types/patient';

// Store for connected devices and their live data
const connectedDevices = new Map<string, {
  data: any;
  lastUpdate: number;
  isConnected: boolean;
}>();

export const usePatientData = () => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(false);

  // Simple, direct function to add a patient
  const addPatient = useCallback((newPatientData: Omit<Patient, 'id' | 'arrivalTime' | 'waitTime' | 'lastUpdate' | 'communicationHistory' | 'deviceStatus'>) => {
    console.log('🏥 [NEW] Adding patient with data:', newPatientData);
    
    const newPatient: Patient = {
      ...newPatientData,
      id: `patient-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      arrivalTime: new Date(),
      waitTime: 0,
      lastUpdate: new Date(),
      communicationHistory: [],
      deviceStatus: 'disconnected',
      lastConnectionTime: undefined,
      disconnectionTime: undefined
    };

    console.log('✅ [NEW] Created patient object:', newPatient);
    
    // Direct state update
    setPatients(currentPatients => {
      const updatedPatients = [...currentPatients, newPatient];
      console.log('📊 [NEW] Updated patients array:', updatedPatients);
      return updatedPatients;
    });
    
    console.log('🎉 [NEW] Patient added successfully');
    return newPatient;
  }, []);

  const updatePatientPriority = useCallback((patientId: string, priority: Patient['priority']) => {
    setPatients(currentPatients =>
      currentPatients.map(patient =>
        patient.id === patientId ? { ...patient, priority, lastUpdate: new Date() } : patient
      )
    );
  }, []);

  const sendBuzzAlert = useCallback((patientId: string, staffId: string) => {
    setPatients(currentPatients =>
      currentPatients.map(patient =>
        patient.id === patientId
          ? {
              ...patient,
              communicationHistory: [
                ...patient.communicationHistory,
                {
                  id: `comm-${Date.now()}`,
                  type: 'buzz',
                  timestamp: new Date(),
                  staffId
                }
              ],
              lastUpdate: new Date()
            }
          : patient
      )
    );
  }, []);

  const updatePatient = useCallback((patientId: string, updatedData: Partial<Patient>) => {
    setPatients(currentPatients =>
      currentPatients.map(patient =>
        patient.id === patientId
          ? { ...patient, ...updatedData, lastUpdate: new Date() }
          : patient
      )
    );
  }, []);

  const removePatient = useCallback((patientId: string) => {
    const patient = patients.find(p => p.id === patientId);
    if (patient) {
      connectedDevices.delete(patient.wristbandId);
    }
    
    setPatients(currentPatients =>
      currentPatients.filter(patient => patient.id !== patientId)
    );
    
    setAlerts(currentAlerts =>
      currentAlerts.filter(alert => alert.patientId !== patientId)
    );
  }, [patients]);

  const disconnectPatient = useCallback((patientId: string) => {
    const patient = patients.find(p => p.id === patientId);
    if (patient) {
      connectedDevices.delete(patient.wristbandId);
      
      setPatients(currentPatients =>
        currentPatients.map(p =>
          p.id === patientId
            ? {
                ...p,
                deviceStatus: 'disconnected',
                disconnectionTime: new Date(),
                lastUpdate: new Date(),
                communicationHistory: [
                  ...p.communicationHistory,
                  {
                    id: `comm-${Date.now()}`,
                    type: 'message',
                    timestamp: new Date(),
                    staffId: 'current-staff',
                    message: 'VitalBand manually disconnected'
                  }
                ]
              }
            : p
        )
      );
    }
  }, [patients]);

  const acknowledgeAlert = useCallback((alertId: string, staffId: string) => {
    setAlerts(currentAlerts =>
      currentAlerts.map(alert =>
        alert.id === alertId
          ? { ...alert, acknowledged: true, acknowledgedBy: staffId }
          : alert
      )
    );
  }, []);

  const registerDeviceData = useCallback((wristbandId: string, data: any) => {
    const now = Date.now();
    connectedDevices.set(wristbandId, {
      data,
      lastUpdate: now,
      isConnected: true
    });

    setPatients(currentPatients =>
      currentPatients.map(patient =>
        patient.wristbandId === wristbandId
          ? {
              ...patient,
              deviceStatus: 'connected',
              lastConnectionTime: new Date(),
              disconnectionTime: undefined,
              vitalSigns: {
                heartRate: data.bpm,
                spO2: data.spo2,
                timestamp: new Date(),
                status: determineVitalStatus(data.bpm, data.spo2)
              },
              lastUpdate: new Date()
            }
          : patient
      )
    );
  }, []);

  const handleDeviceConnectionChange = useCallback((wristbandId: string, isConnected: boolean) => {
    if (isConnected) {
      const existingDevice = connectedDevices.get(wristbandId);
      if (existingDevice) {
        existingDevice.isConnected = true;
        existingDevice.lastUpdate = Date.now();
      }

      setPatients(currentPatients =>
        currentPatients.map(patient =>
          patient.wristbandId === wristbandId
            ? {
                ...patient,
                deviceStatus: 'connected',
                lastConnectionTime: new Date(),
                disconnectionTime: undefined,
                lastUpdate: new Date()
              }
            : patient
        )
      );
    } else {
      const existingDevice = connectedDevices.get(wristbandId);
      if (existingDevice) {
        existingDevice.isConnected = false;
      }

      setPatients(currentPatients =>
        currentPatients.map(patient =>
          patient.wristbandId === wristbandId
            ? {
                ...patient,
                deviceStatus: 'disconnected',
                disconnectionTime: new Date(),
                lastUpdate: new Date()
              }
            : patient
        )
      );
    }
  }, []);

  const reconnectDevice = useCallback(async (patientId: string): Promise<boolean> => {
    const patient = patients.find(p => p.id === patientId);
    if (!patient) return false;

    setPatients(currentPatients =>
      currentPatients.map(p =>
        p.id === patientId
          ? { ...p, deviceStatus: 'connecting' }
          : p
      )
    );

    try {
      await new Promise(resolve => setTimeout(resolve, 2000));
      const success = Math.random() > 0.3;
      
      if (success) {
        handleDeviceConnectionChange(patient.wristbandId, true);
        
        setPatients(currentPatients =>
          currentPatients.map(p =>
            p.id === patientId
              ? {
                  ...p,
                  communicationHistory: [
                    ...p.communicationHistory,
                    {
                      id: `comm-${Date.now()}`,
                      type: 'message',
                      timestamp: new Date(),
                      staffId: 'current-staff',
                      message: 'VitalBand reconnected successfully'
                    }
                  ]
                }
              : p
          )
        );
        
        return true;
      } else {
        setPatients(currentPatients =>
          currentPatients.map(p =>
            p.id === patientId
              ? { ...p, deviceStatus: 'disconnected' }
              : p
          )
        );
        
        return false;
      }
    } catch (error) {
      setPatients(currentPatients =>
        currentPatients.map(p =>
          p.id === patientId
            ? { ...p, deviceStatus: 'disconnected' }
            : p
        )
      );
      
      return false;
    }
  }, [patients, handleDeviceConnectionChange]);

  const getDeviceData = useCallback((wristbandId: string) => {
    const deviceInfo = connectedDevices.get(wristbandId);
    return deviceInfo?.isConnected ? deviceInfo.data : null;
  }, []);

  const isDeviceConnected = useCallback((wristbandId: string) => {
    const deviceInfo = connectedDevices.get(wristbandId);
    return deviceInfo?.isConnected || false;
  }, []);

  const unregisterDeviceData = useCallback((wristbandId: string) => {
    connectedDevices.delete(wristbandId);
    handleDeviceConnectionChange(wristbandId, false);
  }, [handleDeviceConnectionChange]);

  return {
    patients,
    alerts,
    loading,
    acknowledgeAlert,
    sendBuzzAlert,
    updatePatientPriority,
    addPatient,
    updatePatient,
    removePatient,
    disconnectPatient,
    registerDeviceData,
    unregisterDeviceData,
    handleDeviceConnectionChange,
    getDeviceData,
    isDeviceConnected,
    reconnectDevice
  };
};

function determineVitalStatus(heartRate: number, spO2: number): 'normal' | 'warning' | 'critical' {
  if (heartRate > 120 || spO2 < 90) return 'critical';
  if (heartRate > 100 || spO2 < 95) return 'warning';
  return 'normal';
}