export interface VitalSigns {
  heartRate: number;
  spO2: number;
  timestamp: Date;
  status: 'normal' | 'warning' | 'critical';
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  wristbandId: string;
  arrivalTime: Date;
  waitTime: number;
  priority: 'low' | 'medium' | 'high' | 'critical';
  vitalSigns: VitalSigns;
  lastUpdate: Date;
  notes?: string;
  assignedStaff?: string;
  communicationHistory: CommunicationEvent[];
  deviceStatus: 'connected' | 'disconnected' | 'connecting';
  lastConnectionTime?: Date;
  disconnectionTime?: Date;
}

export interface CommunicationEvent {
  id: string;
  type: 'buzz' | 'message' | 'alert';
  timestamp: Date;
  staffId: string;
  message?: string;
}

export interface Alert {
  id: string;
  patientId: string;
  type: 'vital_signs' | 'timeout' | 'emergency' | 'system';
  severity: 'info' | 'warning' | 'critical';
  message: string;
  timestamp: Date;
  acknowledged: boolean;
  acknowledgedBy?: string;
  roomNumber?: string;
  reason?: string;
  requiredActions?: string[];
  deliveryStatus: {
    pushNotification: boolean;
    email: boolean;
    pager: boolean;
    dashboard: boolean;
  };
  recipients: string[];
  escalated: boolean;
  escalationTime?: Date;
}

export interface StaffMember {
  id: string;
  name: string;
  role: 'nurse' | 'doctor' | 'admin' | 'triage';
  permissions: string[];
}