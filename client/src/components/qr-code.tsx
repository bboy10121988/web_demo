import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { QrCode } from "lucide-react";

interface QRCodeGeneratorProps {
  url: string;
  size?: number;
}

export default function QRCodeGenerator({ url, size = 150 }: QRCodeGeneratorProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  useEffect(() => {
    console.log("Generating QR code for URL:", url);
    QRCode.toDataURL(url, {
      width: size,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      },
      errorCorrectionLevel: 'H'
    }).then((dataUrl) => {
      console.log("QR code generated successfully");
      setQrDataUrl(dataUrl);
    }).catch((error) => {
      console.error("QR code generation error:", error);
    });
  }, [url, size]);

  return (
    <div className="flex flex-col items-center">
      <div className="bg-white p-3 rounded-lg border shadow-lg">
        {qrDataUrl ? (
          <img 
            src={qrDataUrl} 
            alt="QR Code for Mobile Access"
            width={size} 
            height={size}
            className="block"
          />
        ) : (
          <div 
            className="flex items-center justify-center bg-gray-100 border-2 border-dashed border-gray-300"
            style={{ width: size, height: size }}
          >
            <div className="text-center">
              <QrCode className="h-8 w-8 mx-auto mb-2 text-gray-400" />
              <p className="text-xs text-gray-500">Generating QR Code...</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}