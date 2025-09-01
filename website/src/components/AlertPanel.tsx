import React from 'react';
import { Alert } from '../types/patient';
import { AlertTriangle, Clock, Check, X, Bell } from 'lucide-react';

interface AlertPanelProps {
  alerts: Alert[];
  onAcknowledge: (alertId: string, staffId: string) => void;
  onDismiss?: (alertId: string) => void;
}

const severityColors = {
  info: 'bg-blue-50 border-blue-200 text-blue-800',
  warning: 'bg-amber-50 border-amber-200 text-amber-800',
  critical: 'bg-red-50 border-red-200 text-red-800'
};

const severityIcons = {
  info: Bell,
  warning: AlertTriangle,
  critical: AlertTriangle
};

export const AlertPanel: React.FC<AlertPanelProps> = ({
  alerts,
  onAcknowledge,
  onDismiss
}) => {
  const unacknowledgedAlerts = alerts.filter(alert => !alert.acknowledged);
  const criticalAlerts = unacknowledgedAlerts.filter(alert => alert.severity === 'critical').length;
  const warningAlerts = unacknowledgedAlerts.filter(alert => alert.severity === 'warning').length;

  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-200">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Active Alerts</h2>
          <div className="flex items-center space-x-4">
            {criticalAlerts > 0 && (
              <span className="bg-red-100 text-red-800 px-2 py-1 rounded-full text-sm font-medium">
                {criticalAlerts} Critical
              </span>
            )}
            {warningAlerts > 0 && (
              <span className="bg-amber-100 text-amber-800 px-2 py-1 rounded-full text-sm font-medium">
                {warningAlerts} Warning
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Alerts List */}
      <div className="max-h-96 overflow-y-auto">
        {unacknowledgedAlerts.length === 0 ? (
          <div className="p-6 text-center text-gray-500">
            <Check className="w-8 h-8 mx-auto mb-2 text-green-500" />
            <p>No active alerts</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {unacknowledgedAlerts
              .sort((a, b) => {
                // Sort by severity first (critical > warning > info), then by timestamp
                const severityOrder = { critical: 3, warning: 2, info: 1 };
                if (severityOrder[a.severity] !== severityOrder[b.severity]) {
                  return severityOrder[b.severity] - severityOrder[a.severity];
                }
                return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
              })
              .map((alert) => {
                const IconComponent = severityIcons[alert.severity];
                return (
                  <div
                    key={alert.id}
                    className={`p-4 border-l-4 ${
                      alert.severity === 'critical' ? 'border-red-500' :
                      alert.severity === 'warning' ? 'border-amber-500' : 'border-blue-500'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-3">
                        <IconComponent className={`w-5 h-5 mt-0.5 ${
                          alert.severity === 'critical' ? 'text-red-600' :
                          alert.severity === 'warning' ? 'text-amber-600' : 'text-blue-600'
                        }`} />
                        <div className="flex-1">
                          <p className="font-medium text-gray-900">{alert.message}</p>
                          <div className="flex items-center space-x-4 mt-1 text-sm text-gray-500">
                            <span>Patient ID: {alert.patientId}</span>
                            <div className="flex items-center space-x-1">
                              <Clock className="w-3 h-3" />
                              <span>{alert.timestamp.toLocaleTimeString()}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2 ml-4">
                        <button
                          onClick={() => onAcknowledge(alert.id, 'current-staff')}
                          className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700 transition-colors"
                        >
                          Acknowledge
                        </button>
                        {onDismiss && (
                          <button
                            onClick={() => onDismiss(alert.id)}
                            className="text-gray-400 hover:text-gray-600 transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
};