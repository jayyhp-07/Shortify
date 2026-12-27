
import { QRCodeCanvas } from 'qrcode.react';
import { useRef } from 'react';

interface QRCodeGeneratorProps {
  value: string;
}

export default function QRCodeGenerator({ value }: QRCodeGeneratorProps) {
  const qrRef = useRef<HTMLDivElement>(null);

  const downloadQRCode = () => {
    const canvas = qrRef.current?.querySelector('canvas');

    if (!canvas) return;

    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');

    link.href = url;
    link.download = 'shortify-qr-code.png';
    link.click();
  };

  if (!value) return null;

  return (
    <div className="qr-generator">
      <h3>QR Code</h3>

      <div ref={qrRef}>
        <QRCodeCanvas
          value={value}
          size={200}
          level="H"
          includeMargin
        />
      </div>

      <button
        type="button"
        className="button button-primary"
        onClick={downloadQRCode}
      >
        Download QR Code
      </button>
    </div>
  );
}
