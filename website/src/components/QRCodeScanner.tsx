import React, { useRef, useEffect, useState } from 'react';
import QrScanner from 'qr-scanner';
import { Camera, X, CheckCircle, AlertCircle } from 'lucide-react';

interface QRCodeScannerProps {
  onScanSuccess: (bandId: string) => void;
  onClose: () => void;
  isOpen: boolean;
}

export const QRCodeScanner: React.FC<QRCodeScannerProps> = ({
  onScanSuccess,
  onClose,
  isOpen
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [scanner, setScanner] = useState<QrScanner | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string>('');
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);
  const [scannedDevices, setScannedDevices] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen || !videoRef.current || isInitializing) return;

    const initializeScanner = async () => {
      setIsInitializing(true);
      try {
        // Check if camera is available
        const hasCamera = await QrScanner.hasCamera();
        if (!hasCamera) {
          setError('No camera detected. Please ensure your device has a working camera.');
          setIsInitializing(false);
          return;
        }

        // Create scanner instance
        const qrScanner = new QrScanner(
          videoRef.current!,
          (result) => {
            // Strict validation for VitalBand QR codes only
            const bandIdMatch = result.data.match(/^VB\d{3,4}$/i);
            if (bandIdMatch) {
              const bandId = bandIdMatch[0].toUpperCase();
              
              // Track scanned devices for user feedback
              setScannedDevices(prev => {
                if (!prev.includes(bandId)) {
                  return [...prev, bandId];
                }
                return prev;
              });
              
              console.log(`📱 Valid VitalBand QR code scanned: ${bandId}`);
              onScanSuccess(bandId);
            } else {
              console.log(`❌ Invalid QR code scanned: ${result.data}`);
              setError('Invalid QR code. Please scan only VitalBand QR codes (format: VB001, VB002, etc.)');
              setTimeout(() => setError(''), 3000);
            }
          },
          {
            highlightScanRegion: true,
            highlightCodeOutline: true,
            preferredCamera: 'environment', // Use back camera on mobile
            maxScansPerSecond: 5,
          }
        );

        setScanner(qrScanner);

        // Start scanning
        await qrScanner.start();
        setIsScanning(true);
        setHasPermission(true);
        setError('');
        setIsInitializing(false);

      } catch (err) {
        console.error('Scanner initialization error:', err);
        setIsInitializing(false);
        if (err instanceof Error) {
          if (err.name === 'NotAllowedError') {
            setError('Camera permission denied. Please allow camera access and try again.');
            setHasPermission(false);
          } else if (err.name === 'NotFoundError') {
            setError('No camera found. Please ensure your device has a working camera.');
          } else {
            setError('Failed to initialize camera. Please check your camera settings.');
          }
        }
      }
    };

    initializeScanner();

    return () => {
      if (scanner) {
        try {
          scanner.stop();
          scanner.destroy();
        } catch (err) {
          // Ignore cleanup errors
          console.warn('Scanner cleanup warning:', err);
        }
      }
      setIsScanning(false);
      setIsInitializing(false);
    };
  }, [isOpen]);

  const handleClose = () => {
    if (scanner) {
      try {
        scanner.stop();
      } catch (err) {
        // Ignore stop errors during close
        console.warn('Scanner stop warning:', err);
      }
    }
    setIsScanning(false);
    setIsInitializing(false);
    setError('');
    onClose();
  };

  const handleRetryPermission = async () => {
    setError('');
    setHasPermission(null);
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach(track => track.stop());
      setHasPermission(true);
      // Reinitialize scanner instead of reloading page
      if (videoRef.current && !isInitializing) {
        const initializeScanner = async () => {
          setIsInitializing(true);
          try {
            const qrScanner = new QrScanner(
              videoRef.current!,
              (result) => {
                const bandIdMatch = result.data.match(/^VB\d{3,4}$/i);
                if (bandIdMatch) {
                  const bandId = bandIdMatch[0].toUpperCase();
                  onScanSuccess(bandId);
                } else {
                  setError('Invalid wristband QR code. Please scan a valid VitalBand QR code.');
                  setTimeout(() => setError(''), 3000);
                }
              },
              {
                highlightScanRegion: true,
                highlightCodeOutline: true,
                preferredCamera: 'environment',
                maxScansPerSecond: 5,
              }
            );

            setScanner(qrScanner);
            await qrScanner.start();
            setIsScanning(true);
            setIsInitializing(false);
          } catch (err) {
            setIsInitializing(false);
            setError('Failed to reinitialize camera.');
          }
        };
        initializeScanner();
      }
    } catch (err) {
      setHasPermission(false);
      setError('Camera permission is required to scan QR codes.');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
            <Camera className="w-5 h-5 text-blue-600" />
            <span>Scan Wristband QR Code</span>
          </h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scanner Content */}
        <div className="p-6">
          {hasPermission === false ? (
            <div className="text-center py-8">
              <AlertCircle className="w-12 h-12 mx-auto mb-4 text-red-500" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Camera Permission Required</h3>
              <p className="text-gray-600 mb-4">
                Please allow camera access to scan QR codes on patient wristbands.
              </p>
              <button
                onClick={handleRetryPermission}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                Grant Camera Permission
              </button>
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <AlertCircle className="w-12 h-12 mx-auto mb-4 text-red-500" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Scanner Error</h3>
              <p className="text-red-600 mb-4">{error}</p>
              <button
                onClick={() => setError('')}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                Try Again
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Scanner Video */}
              <div className="relative bg-black rounded-lg overflow-hidden">
                <video
                  ref={videoRef}
                  className="w-full h-64 object-cover"
                  playsInline
                  muted
                />
                {(isInitializing || !isScanning) && (
                  <div className="absolute inset-0 flex items-center justify-center bg-gray-900 bg-opacity-50">
                    <div className="text-white text-center">
                      <Camera className="w-8 h-8 mx-auto mb-2" />
                      <p>{isInitializing ? 'Initializing camera...' : 'Camera ready'}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Instructions */}
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <div className="flex items-start space-x-3">
                  <CheckCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-blue-900 mb-1">VitalBand QR Code Scanning</h4>
                    <ul className="text-sm text-blue-800 space-y-1">
                      <li>• Position the VitalBand QR code within the camera frame</li>
                      <li>• Ensure adequate lighting for clear scanning</li>
                      <li>• Only scan QR codes from VitalBand devices</li>
                      <li>• Valid format: VB001, VB002, VB003, etc.</li>
                      <li>• Do not scan other types of QR codes</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Scanned Devices History */}
              {scannedDevices.length > 0 && (
                <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                  <h5 className="font-medium text-green-900 mb-2">Recently Scanned VitalBands</h5>
                  <div className="flex flex-wrap gap-2">
                    {scannedDevices.map((deviceId) => (
                      <span
                        key={deviceId}
                        className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium"
                      >
                        {deviceId}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Manual Entry Option */}
              <div className="text-center pt-4 border-t border-gray-200">
                <p className="text-sm text-gray-600 mb-2">Having trouble scanning?</p>
                <button
                  onClick={() => {
                    const manualId = prompt('Enter VitalBand ID manually (format: VB001, VB002, etc.):');
                    if (manualId && /^VB\d{3,4}$/i.test(manualId)) {
                      const bandId = manualId.toUpperCase();
                      console.log(`⌨️ Manual VitalBand ID entered: ${bandId}`);
                      onScanSuccess(bandId);
                    } else if (manualId) {
                      setError('Invalid VitalBand ID format. Please use format: VB001, VB002, etc.');
                      setTimeout(() => setError(''), 3000);
                    }
                  }}
                  className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                >
                  Enter VitalBand ID Manually
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};