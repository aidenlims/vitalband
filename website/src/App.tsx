import React, { useState, useEffect } from 'react';
import { usePatientData } from './hooks/usePatientData';
import { DashboardHeader } from './components/DashboardHeader';
import { AlertPanel } from './components/AlertPanel';
import { PatientQueue } from './components/PatientQueue';
import { VitalSignsOverview } from './components/VitalSignsOverview';
import { PatientRegistrationModal } from './components/PatientRegistrationModal';
import { PatientDetailsModal } from './components/PatientDetailsModal';
import { SuccessToast } from './components/SuccessToast';
import { ConfirmationDialog } from './components/ConfirmationDialog';
import { Plus } from 'lucide-react';
import { Patient } from './types/patient';

// Add logging for patients state changes
export default function App() {
  const { 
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
  } = usePatientData();

  // Log patients state changes
  useEffect(() => {
    console.log('🔄 App.tsx - Patients state updated:');
    console.log('📊 Total patients count:', patients.length);
    console.log('📋 Patients list:', patients.map(p => ({ 
      id: p.id, 
      name: p.name, 
      priority: p.priority,
      wristbandId: p.wristbandId 
    })));
  }, [patients]);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterBy, setFilterBy] = useState('all');
  const [isRegistrationModalOpen, setIsRegistrationModalOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [viewingPatient, setViewingPatient] = useState<Patient | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [confirmationDialog, setConfirmationDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    type: 'danger' | 'warning' | 'info';
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    type: 'warning'
  });

  // Filter patients based on search and filter criteria
  const filteredPatients = patients.filter(patient => {
    // Search filter
    const matchesSearch = searchQuery === '' || 
      patient.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient.wristbandId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient.id.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    // Category filter
    switch (filterBy) {
      case 'critical':
        return patient.priority === 'critical';
      case 'high':
        return patient.priority === 'high';
      case 'alerts':
        return patient.vitalSigns.status !== 'normal';
      case 'waiting':
        return patient.waitTime > 60; // More than 1 hour
      default:
        return true;
    }
  });

  // Calculate dashboard statistics
  const stats = {
    totalPatients: patients.length,
    criticalAlerts: alerts.filter(alert => !alert.acknowledged && alert.severity === 'critical').length,
    averageWaitTime: patients.length > 0 ? Math.round(patients.reduce((sum, p) => sum + p.waitTime, 0) / patients.length) : 0
  };

  // Categorize patients for different queues
  const criticalPatients = filteredPatients.filter(p => p.priority === 'critical' || p.vitalSigns.status === 'critical');
  const highPriorityPatients = filteredPatients.filter(p => p.priority === 'high' && p.vitalSigns.status !== 'critical');
  const regularPatients = filteredPatients.filter(p => p.priority === 'medium' || p.priority === 'low').filter(p => !criticalPatients.includes(p) && !highPriorityPatients.includes(p));

  // Log filtered patients for debugging
  useEffect(() => {
    console.log('🔍 App.tsx - Filtered patients updated:');
    console.log('📊 Total filtered patients:', filteredPatients.length);
    console.log('🚨 Critical patients:', criticalPatients.length, criticalPatients.map(p => p.name));
    console.log('⚠️ High priority patients:', highPriorityPatients.length, highPriorityPatients.map(p => p.name));
    console.log('📋 Regular patients:', regularPatients.length, regularPatients.map(p => p.name));
    console.log('🔎 Search query:', searchQuery);
    console.log('🏷️ Filter by:', filterBy);
  }, [filteredPatients, criticalPatients, highPriorityPatients, regularPatients, searchQuery, filterBy]);

  const handleBuzzAlert = (patientId: string) => {
    sendBuzzAlert(patientId, 'current-staff');
    // In a real app, this would trigger hardware buzz on the wristband
  };

  const handlePriorityChange = (patientId: string, priority: Patient['priority']) => {
    updatePatientPriority(patientId, priority);
  };

  const handleAcknowledgeAlert = (alertId: string, staffId: string) => {
    acknowledgeAlert(alertId, staffId);
  };

  const handleAddPatient = () => {
    setEditingPatient(null);
    setIsRegistrationModalOpen(true);
  };

  const handleEditPatient = (patient: Patient) => {
    setEditingPatient(patient);
    setIsRegistrationModalOpen(true);
  };

  const handleViewPatientDetails = (patient: Patient) => {
    setViewingPatient(patient);
    setIsDetailsModalOpen(true);
  };

  const handleSavePatient = (patientData: Omit<Patient, 'id' | 'arrivalTime' | 'waitTime' | 'lastUpdate' | 'communicationHistory'>) => {
    console.log('🏥 [REWRITE] handleSavePatient called with data:', JSON.stringify(patientData, null, 2));
    
    if (editingPatient) {
      console.log('✏️ [REWRITE] Updating existing patient:', editingPatient.id);
      const { deviceStatus, lastConnectionTime, ...updateData } = patientData;
      updatePatient(editingPatient.id, updateData);
      setSuccessMessage('Patient information updated successfully');
      setShowSuccessToast(true);
      setIsRegistrationModalOpen(false);
      setEditingPatient(null);
    } else {
      console.log('➕ [REWRITE] Registering new patient...');
      console.log('🔧 [NEW] Processing patient data for registration...');
      
      try {
        console.log('🚀 [REWRITE] Calling addPatient function...');
        const addedPatient = addPatient(patientData);
        console.log('✅ [REWRITE] addPatient returned:', JSON.stringify(addedPatient, null, 2));
        
        setSuccessMessage(`Patient ${patientData.name} registered successfully`);
        setShowSuccessToast(true);
        
        // Close modal immediately
        setIsRegistrationModalOpen(false);
        setEditingPatient(null);
        
        console.log('🎉 [NEW] Registration completed successfully');
      } catch (error) {
        console.error('❌ [REWRITE] Error during patient registration:', error);
      }
    }
  };

  const handleRemovePatient = (patientId: string) => {
    const patient = patients.find(p => p.id === patientId);
    if (!patient) return;

    setConfirmationDialog({
      isOpen: true,
      title: 'Remove Patient',
      message: `Are you sure you want to remove ${patient.name} from the system? This action cannot be undone.`,
      onConfirm: () => {
        removePatient(patientId);
        setSuccessMessage('Patient removed from system');
        setShowSuccessToast(true);
        setConfirmationDialog(prev => ({ ...prev, isOpen: false }));
      },
      type: 'danger'
    });
  };

  const handleDisconnectPatient = (patientId: string) => {
    const patient = patients.find(p => p.id === patientId);
    if (!patient) return;

    setConfirmationDialog({
      isOpen: true,
      title: 'Disconnect Wristband',
      message: `Are you sure you want to disconnect ${patient.name}'s wristband? They will no longer be monitored.`,
      onConfirm: () => {
        disconnectPatient(patientId);
        setSuccessMessage('Wristband disconnected');
        setShowSuccessToast(true);
        setConfirmationDialog(prev => ({ ...prev, isOpen: false }));
      },
      type: 'warning'
    });
  };

  const handleReconnectPatient = async (patientId: string) => {
    const patient = patients.find(p => p.id === patientId);
    if (!patient) return;

    try {
      const success = await reconnectDevice(patientId);
      if (success) {
        setSuccessMessage(`VitalBand ${patient.wristbandId} reconnected successfully`);
        setShowSuccessToast(true);
      } else {
        setSuccessMessage(`Failed to reconnect VitalBand ${patient.wristbandId}. Please try again.`);
        setShowSuccessToast(true);
      }
      setShowSuccessToast(true);
    } catch (error) {
      console.error('Error reconnecting patient:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading VitalBand Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Dashboard Header */}
      <DashboardHeader
        stats={stats}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        filterBy={filterBy}
        onFilterChange={setFilterBy}
      />

      <div className="px-6 py-6">
        {/* Add Patient Button */}
        <div className="mb-6">
          <button
            onClick={handleAddPatient}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center space-x-2 shadow-md"
          >
            <Plus className="w-5 h-5" />
            <span>Add Patient</span>
          </button>
        </div>

        {/* Top Row: Vital Signs Overview and Alert Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-2">
            <VitalSignsOverview patients={patients} />
          </div>
          <div>
            <AlertPanel
              alerts={alerts}
              onAcknowledge={handleAcknowledgeAlert}
            />
          </div>
        </div>

        {/* Patient Queues */}
        <div className="space-y-6">
          {/* Critical Patients Queue */}
          {criticalPatients.length > 0 && (
            <PatientQueue
              patients={criticalPatients}
              onBuzzAlert={handleBuzzAlert}
              onPriorityChange={handlePriorityChange}
              onEditPatient={handleEditPatient}
              onRemovePatient={handleRemovePatient}
              onDisconnectPatient={handleDisconnectPatient}
              onViewPatientDetails={handleViewPatientDetails}
              onReconnectPatient={handleReconnectPatient}
              getDeviceData={getDeviceData}
              isDeviceConnected={isDeviceConnected}
              title="🚨 Critical Patients"
              emptyMessage="No critical patients - all clear!"
            />
          )}

          {/* High Priority Queue */}
          <PatientQueue
            patients={highPriorityPatients}
            onBuzzAlert={handleBuzzAlert}
            onPriorityChange={handlePriorityChange}
            onEditPatient={handleEditPatient}
            onRemovePatient={handleRemovePatient}
            onDisconnectPatient={handleDisconnectPatient}
            onViewPatientDetails={handleViewPatientDetails}
            onReconnectPatient={handleReconnectPatient}
            getDeviceData={getDeviceData}
            isDeviceConnected={isDeviceConnected}
            title="⚠️ High Priority Patients"
            emptyMessage="No high priority patients"
          />

          {/* Regular Queue */}
          <PatientQueue
            patients={regularPatients}
            onBuzzAlert={handleBuzzAlert}
            onPriorityChange={handlePriorityChange}
            onEditPatient={handleEditPatient}
            onRemovePatient={handleRemovePatient}
            onDisconnectPatient={handleDisconnectPatient}
            onViewPatientDetails={handleViewPatientDetails}
            onReconnectPatient={handleReconnectPatient}
            getDeviceData={getDeviceData}
            isDeviceConnected={isDeviceConnected}
            title="📋 Regular Queue"
            emptyMessage="No patients in regular queue"
          />
        </div>

        {/* Empty State when no patients match filters */}
        {filteredPatients.length === 0 && patients.length > 0 && (
          <div className="text-center py-12">
            <div className="text-gray-400 mb-4">
              <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 15c-2.034 0-3.9.785-5.291 2.062M6.343 6.343A7.963 7.963 0 0112 4.5c2.034 0 3.9.785 5.291 2.062" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No patients found</h3>
            <p className="text-gray-500">Try adjusting your search terms or filters to find patients.</p>
          </div>
        )}
      </div>

      {/* Patient Registration Modal */}
      <PatientRegistrationModal
        isOpen={isRegistrationModalOpen}
        onClose={() => {
          setIsRegistrationModalOpen(false);
          setEditingPatient(null);
        }}
        onSave={handleSavePatient}
        editingPatient={editingPatient}
        onDeviceDataReceived={registerDeviceData}
        onDeviceConnectionChange={handleDeviceConnectionChange}
      />

      {/* Patient Details Modal */}
      <PatientDetailsModal
        patient={viewingPatient}
        isOpen={isDetailsModalOpen}
        onClose={() => {
          setIsDetailsModalOpen(false);
          setViewingPatient(null);
        }}
        onReconnect={handleReconnectPatient}
        liveVitalSigns={viewingPatient && isDeviceConnected(viewingPatient.wristbandId) ? (() => {
          const data = getDeviceData(viewingPatient.wristbandId);
          return data ? {
            heartRate: data.bpm,
            spO2: data.spo2,
            timestamp: new Date(),
            status: data.bpm > 120 || data.spo2 < 90 ? 'critical' : data.bpm > 100 || data.spo2 < 95 ? 'warning' : 'normal'
          } : null;
        })() : null}
        isDeviceConnected={viewingPatient ? isDeviceConnected(viewingPatient.wristbandId) : false}
      />

      {/* Success Toast */}
      <SuccessToast
        message={successMessage}
        isVisible={showSuccessToast}
        onClose={() => setShowSuccessToast(false)}
      />

      {/* Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={confirmationDialog.isOpen}
        title={confirmationDialog.title}
        message={confirmationDialog.message}
        onConfirm={confirmationDialog.onConfirm}
        onCancel={() => setConfirmationDialog(prev => ({ ...prev, isOpen: false }))}
        type={confirmationDialog.type}
        confirmText={confirmationDialog.type === 'danger' ? 'Remove' : 'Confirm'}
      />
    </div>
  );
}