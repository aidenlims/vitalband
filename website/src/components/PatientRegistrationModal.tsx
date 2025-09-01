import React, { useState, useEffect } from 'react';
import { X, User, Hash, Save, AlertCircle, Camera, Activity, CheckCircle } from 'lucide-react';
import { Patient } from '../types/patient';
import { QRCodeScanner } from './QRCodeScanner';
import { VitalBandConnector } from './VitalBandConnector';
import { VitalBandData } from '../types/bluetooth';

interface PatientRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (patient: Omit<Patient, 'id' | 'arrivalTime' | 'waitTime' | 'lastUpdate' | 'communicationHistory'>) => void;
  editingPatient?: Patient | null;
  onDeviceDataReceived: (wristbandId: string, data: any) => void;
  onDeviceConnectionChange: (wristbandId: string, isConnected: boolean) => void;
}

// Remove random generation - use empty defaults
const getEmptyPatientData = () => ({
  name: '',
  age: 0,
  gender: 'male' as const,
  wristbandId: '',
  priority: 'medium' as const,
  vitalSigns: {
    heartRate: 0,
    spO2: 0,
    timestamp: new Date(),
    status: 'normal' as const
  },
  notes: '',
  deviceStatus: 'disconnected' as const,
  lastConnectionTime: undefined,
  disconnectionTime: undefined
});

export const PatientRegistrationModal: React.FC<PatientRegistrationModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingPatient,
  onDeviceDataReceived,
  onDeviceConnectionChange
}) => {
  const [formData, setFormData] = useState(getEmptyPatientData());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [isVitalBandConnected, setIsVitalBandConnected] = useState(false);
  const [currentVitalSigns, setCurrentVitalSigns] = useState<VitalBandData | null>(null);
  const [currentStep, setCurrentStep] = useState(1);

  useEffect(() => {
    if (editingPatient) {
      setFormData({
        name: editingPatient.name,
        age: editingPatient.age,
        gender: editingPatient.gender,
        wristbandId: editingPatient.wristbandId,
        priority: editingPatient.priority,
        vitalSigns: editingPatient.vitalSigns,
        notes: editingPatient.notes || '',
        deviceStatus: editingPatient.deviceStatus,
        lastConnectionTime: editingPatient.lastConnectionTime,
        disconnectionTime: editingPatient.disconnectionTime
      });
      setCurrentStep(2); // Skip device connection for editing
    } else {
      setFormData(getEmptyPatientData());
      setCurrentStep(1);
    }
    setErrors({});
    setIsVitalBandConnected(false);
    setCurrentVitalSigns(null);
  }, [editingPatient, isOpen]);

  const handleVitalBandData = (data: VitalBandData) => {
    console.log('📡 Received VitalBand data:', data);
    setCurrentVitalSigns(data);
    
    // Register device data with the main system
    if (formData.wristbandId) {
      onDeviceDataReceived(formData.wristbandId, data);
    }
    
    // Update vital signs in form data with -1 handling
    setFormData(prev => ({
      ...prev,
      vitalSigns: {
        heartRate: data.bpm === -1 ? 0 : data.bpm,
        spO2: data.spo2 === -1 ? 0 : data.spo2,
        timestamp: new Date(),
        status: determineVitalStatus(data.bpm, data.spo2)
      }
    }));
  };

  const determineVitalStatus = (heartRate: number, spO2: number): 'normal' | 'warning' | 'critical' => {
    // Handle -1 values as invalid readings
    if (heartRate === -1 || spO2 === -1) return 'normal';
    if (heartRate > 120 || spO2 < 90) return 'critical';
    if (heartRate > 100 || spO2 < 95) return 'warning';
    return 'normal';
  };

  const handleVitalBandConnection = (isConnected: boolean) => {
    console.log(`🔗 VitalBand connection status changed: ${isConnected ? 'CONNECTED' : 'DISCONNECTED'}`);
    setIsVitalBandConnected(isConnected);
    
    // Notify main system of connection change
    if (formData.wristbandId) {
      onDeviceConnectionChange(formData.wristbandId, isConnected);
    }
    
    // Auto-advance to next step when connected
    if (isConnected && currentStep === 1) {
      console.log('✅ Device connected, advancing to patient information step');
      setCurrentStep(2);
    }
  };

  const handleQRScanSuccess = (bandId: string) => {
    console.log(`📱 QR Code scanned successfully: ${bandId}`);
    handleInputChange('wristbandId', bandId);
    setShowQRScanner(false);
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Patient name is required';
    }

    if (!formData.age || formData.age < 1 || formData.age > 120) {
      newErrors.age = 'Please enter a valid age (1-120)';
    }

    if (!formData.wristbandId.trim()) {
      newErrors.wristbandId = 'Wristband ID is required';
    } else if (!formData.wristbandId.match(/^VB\d{3,4}$/i)) {
      newErrors.wristbandId = 'Wristband ID must be in format VB001, VB002, etc.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    console.log('📋 [REGISTRATION] Form submission started...');
    
    if (!validateForm()) {
      console.log('❌ [REGISTRATION] Form validation failed');
      return;
    }

    console.log('✅ [REGISTRATION] Form validation passed');
    setIsSubmitting(true);
    
    try {
      // Prepare final patient data
      const finalPatientData = {
        ...formData,
        deviceStatus: isVitalBandConnected ? 'connected' as const : 'disconnected' as const,
        lastConnectionTime: isVitalBandConnected ? new Date() : undefined
      };
      
      console.log('📤 [REGISTRATION] Submitting patient data:', finalPatientData);
      
      onSave(finalPatientData);
      
      console.log('✅ [REGISTRATION] Patient data submitted successfully');
      
      // Close modal immediately after successful submission
      onClose();
      
    } catch (error) {
      console.error('❌ [REGISTRATION] Error during submission:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  const handleNextStep = () => {
    if (currentStep === 1 && formData.wristbandId) {
      setCurrentStep(2);
    }
  };

  const handlePreviousStep = () => {
    if (currentStep === 2) {
      setCurrentStep(1);
    }
  };

  const formatVitalDisplay = (value: number, type: 'bpm' | 'spo2') => {
    if (value === -1) {
      return { display: 'No Signal', color: 'text-gray-500' };
    }
    return { display: type === 'spo2' ? `${value}%` : value.toString(), color: 'text-green-600' };
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 flex items-center space-x-2">
              <User className="w-6 h-6 text-blue-600" />
              <span>{editingPatient ? 'Edit Patient Information' : 'Patient Registration'}</span>
            </h2>
            {!editingPatient && (
              <div className="flex items-center space-x-4 mt-2">
                <div className={`flex items-center space-x-2 ${currentStep >= 1 ? 'text-blue-600' : 'text-gray-400'}`}>
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${
                    currentStep >= 1 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'
                  }`}>1</div>
                  <span className="text-sm">Scan & Connect</span>
                </div>
                <div className={`w-8 h-0.5 ${currentStep >= 2 ? 'bg-blue-600' : 'bg-gray-200'}`}></div>
                <div className={`flex items-center space-x-2 ${currentStep >= 2 ? 'text-blue-600' : 'text-gray-400'}`}>
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${
                    currentStep >= 2 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'
                  }`}>2</div>
                  <span className="text-sm">Patient Info</span>
                </div>
              </div>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            disabled={isSubmitting}
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Step 1: Device Setup (only for new patients) */}
          {!editingPatient && currentStep === 1 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center space-x-2">
                  <Hash className="w-5 h-5 text-blue-600" />
                  <span>Step 1: Scan VitalBand QR Code</span>
                </h3>
                
                {/* Wristband ID Section */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    VitalBand ID *
                  </label>
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      value={formData.wristbandId}
                      onChange={(e) => handleInputChange('wristbandId', e.target.value.toUpperCase())}
                      className={`flex-1 px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        errors.wristbandId ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="VB001"
                      pattern="VB\d{3,4}"
                      disabled={isSubmitting}
                    />
                    <button
                      type="button"
                      onClick={() => setShowQRScanner(true)}
                      className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors flex items-center space-x-2"
                      disabled={isSubmitting}
                    >
                      <Camera className="w-4 h-4" />
                      <span>Scan QR</span>
                    </button>
                  </div>
                  {errors.wristbandId && (
                    <p className="mt-1 text-sm text-red-600 flex items-center">
                      <AlertCircle className="w-4 h-4 mr-1" />
                      {errors.wristbandId}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-gray-500">
                    Format: VB001, VB002, VB003, etc.
                  </p>
                </div>

                {/* VitalBand Connection - only show if valid ID entered */}
                {formData.wristbandId && formData.wristbandId.match(/^VB\d{3,4}$/i) && (
                  <VitalBandConnector
                    onDataReceived={handleVitalBandData}
                    onConnectionChange={handleVitalBandConnection}
                    targetDeviceId={formData.wristbandId}
                  />
                )}
              </div>

              {/* Step 1 Navigation */}
              <div className="flex justify-between pt-6 border-t border-gray-200">
                <div></div>
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                  disabled={!formData.wristbandId || !formData.wristbandId.match(/^VB\d{3,4}$/i)}
                >
                  <span>Continue to Patient Info</span>
                  {isVitalBandConnected && <CheckCircle className="w-4 h-4" />}
                </button>
              </div>

              {/* Device Connection Status */}
              {formData.wristbandId && formData.wristbandId.match(/^VB\d{3,4}$/i) && (
                <div className={`p-4 rounded-lg border ${
                  isVitalBandConnected ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'
                }`}>
                  <div className="flex items-center space-x-2">
                    {isVitalBandConnected ? (
                      <>
                        <CheckCircle className="w-5 h-5 text-green-600" />
                        <span className="font-medium text-green-900">VitalBand {formData.wristbandId} Connected</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-5 h-5 text-amber-600" />
                        <span className="font-medium text-amber-900">Connect to VitalBand {formData.wristbandId}</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm mt-1 ${isVitalBandConnected ? 'text-green-700' : 'text-amber-700'}">
                    {isVitalBandConnected 
                      ? 'Device is connected and ready for patient registration'
                      : 'Please connect to the VitalBand device to continue'
                    }
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Step 2: Patient Information */}
          {(editingPatient || currentStep === 2) && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center space-x-2">
                  <User className="w-5 h-5 text-blue-600" />
                  <span>{editingPatient ? 'Patient Information' : 'Step 2: Patient Information'}</span>
                </h3>

                {/* Live Vital Signs Display with -1 handling */}
                {isVitalBandConnected && currentVitalSigns && (
                  <div className="mb-6">
                    <h4 className="text-md font-medium text-gray-900 mb-3 flex items-center space-x-2">
                      <Activity className="w-5 h-5 text-green-600" />
                      <span>Live Readings from {formData.wristbandId}</span>
                      <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs">
                        Real-time
                      </span>
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-green-50 rounded-lg border border-green-200">
                      <div className="text-center">
                        <div className={`text-2xl font-bold ${formatVitalDisplay(currentVitalSigns.spo2, 'spo2').color}`}>
                          {formatVitalDisplay(currentVitalSigns.spo2, 'spo2').display}
                        </div>
                        <div className="text-sm text-green-700">SpO₂</div>
                        {currentVitalSigns.spo2 === -1 && (
                          <div className="text-xs text-red-500">Sensor not detecting</div>
                        )}
                      </div>
                      <div className="text-center">
                        <div className={`text-2xl font-bold ${formatVitalDisplay(currentVitalSigns.bpm, 'bpm').color}`}>
                          {formatVitalDisplay(currentVitalSigns.bpm, 'bpm').display}
                        </div>
                        <div className="text-sm text-green-700">BPM</div>
                        {currentVitalSigns.bpm === -1 && (
                          <div className="text-xs text-red-500">Sensor not detecting</div>
                        )}
                      </div>
                      <div className="text-center">
                        <div className={`text-lg font-bold ${
                          currentVitalSigns.fall === 1 ? 'text-red-600' : 
                          currentVitalSigns.fall === 0 ? 'text-green-600' : 'text-gray-600'
                        }`}>
                          {currentVitalSigns.fall === 1 ? 'FALL DETECTED' : 
                           currentVitalSigns.fall === 0 ? 'Normal' : 'No Signal'}
                        </div>
                        <div className="text-sm text-green-700">Fall Detection</div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Patient Name *
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        errors.name ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="Enter patient full name"
                      disabled={isSubmitting}
                    />
                    {errors.name && (
                      <p className="mt-1 text-sm text-red-600 flex items-center">
                        <AlertCircle className="w-4 h-4 mr-1" />
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Age *
                    </label>
                    <input
                      type="number"
                      value={formData.age || ''}
                      onChange={(e) => handleInputChange('age', parseInt(e.target.value) || 0)}
                      className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        errors.age ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="Enter age"
                      min="1"
                      max="120"
                      disabled={isSubmitting}
                    />
                    {errors.age && (
                      <p className="mt-1 text-sm text-red-600 flex items-center">
                        <AlertCircle className="w-4 h-4 mr-1" />
                        {errors.age}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Gender *
                    </label>
                    <select
                      value={formData.gender}
                      onChange={(e) => handleInputChange('gender', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      disabled={isSubmitting}
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Priority Level *
                    </label>
                    <select
                      value={formData.priority}
                      onChange={(e) => handleInputChange('priority', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      disabled={isSubmitting}
                    >
                      <option value="low">Low Priority</option>
                      <option value="medium">Medium Priority</option>
                      <option value="high">High Priority</option>
                      <option value="critical">Critical Priority</option>
                    </select>
                  </div>
                </div>

                {/* Wristband ID Display (for step 2) */}
                {!editingPatient && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      VitalBand ID
                    </label>
                    <div className="flex items-center space-x-2 px-3 py-2 bg-gray-50 border border-gray-300 rounded-md">
                      <Hash className="w-4 h-4 text-gray-500" />
                      <span className="font-medium text-gray-900">{formData.wristbandId}</span>
                      {isVitalBandConnected && (
                        <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs">
                          Connected
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Notes */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Medical Notes (Optional)
                  </label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => handleInputChange('notes', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={3}
                    placeholder="Enter any relevant medical notes or observations..."
                    disabled={isSubmitting}
                  />
                </div>
              </div>

              {/* Step 2 Navigation */}
              <div className="flex justify-between pt-6 border-t border-gray-200">
                {!editingPatient && (
                  <button
                    type="button"
                    onClick={handlePreviousStep}
                    className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
                    disabled={isSubmitting}
                  >
                    Back to Device Setup
                  </button>
                )}
                <div className="flex space-x-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
                    disabled={isSubmitting}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={isSubmitting || !formData.name.trim() || !formData.age || !formData.wristbandId}
                  >
                    <Save className="w-4 h-4" />
                    <span>
                      {isSubmitting ? 'Registering...' : (editingPatient ? 'Update Patient' : 'Register Patient')}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </form>
      </div>

      {/* QR Code Scanner */}
      <QRCodeScanner
        isOpen={showQRScanner}
        onClose={() => setShowQRScanner(false)}
        onScanSuccess={handleQRScanSuccess}
      />
    </div>
  );
};

// Helper function for vital display formatting
const formatVitalDisplay = (value: number, type: 'bpm' | 'spo2') => {
  if (value === -1) {
    return { display: 'No Signal', color: 'text-gray-500' };
  }
  
  if (type === 'bpm') {
    if (value > 120) return { display: value.toString(), color: 'text-red-600' };
    if (value > 100) return { display: value.toString(), color: 'text-orange-600' };
    if (value < 60) return { display: value.toString(), color: 'text-orange-600' };
    return { display: value.toString(), color: 'text-green-600' };
  } else {
    if (value < 90) return { display: `${value}%`, color: 'text-red-600' };
    if (value < 95) return { display: `${value}%`, color: 'text-orange-600' };
    return { display: `${value}%`, color: 'text-green-600' };
  }
};