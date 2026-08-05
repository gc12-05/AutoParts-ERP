import { useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import toast from 'react-hot-toast';

/**
 * Escáner de cámara para QR y códigos de barras (usa html5-qrcode,
 * que soporta ambos formatos con el mismo decoder).
 */
export default function BarcodeScanner({ onDetected, onClose }) {
  const containerId = 'barcode-scanner-region';
  const scannerRef = useRef(null);

  useEffect(() => {
    const scanner = new Html5Qrcode(containerId);
    scannerRef.current = scanner;

    scanner
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 150 } },
        (decodedText) => {
          onDetected(decodedText);
          scanner.stop().catch(() => {});
        },
        () => {} // errores de frame silenciosos (normal mientras enfoca)
      )
      .catch(() => toast.error('No se pudo acceder a la cámara'));

    return () => {
      scannerRef.current?.stop().catch(() => {});
    };
  }, [onDetected]);

  return (
    <div>
      <div id={containerId} className="rounded-lg overflow-hidden" />
      <button onClick={onClose} className="btn-secondary w-full mt-3">
        Cancelar escaneo
      </button>
    </div>
  );
}
