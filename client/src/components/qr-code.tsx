import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { QrCode, Smartphone } from "lucide-react";

interface QRCodeGeneratorProps {
  url: string;
  size?: number;
}

export default function QRCodeGenerator({ url, size = 150 }: QRCodeGeneratorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [qrGenerated, setQrGenerated] = useState(false);

  useEffect(() => {
    if (canvasRef.current && isOpen && !qrGenerated) {
      console.log("Generating QR code for URL:", url);
      QRCode.toCanvas(canvasRef.current, url, {
        width: size,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        },
        errorCorrectionLevel: 'M'
      }).then(() => {
        console.log("QR code generated successfully");
        setQrGenerated(true);
      }).catch((error) => {
        console.error("QR code generation error:", error);
      });
    }
  }, [url, size, isOpen, qrGenerated]);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      setQrGenerated(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="flex items-center space-x-2 bg-white/10 border-white/20 text-white hover:bg-white/20">
          <Smartphone className="h-4 w-4" />
          <span>Mobile</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <QrCode className="h-5 w-5" />
            <span>Scan for Mobile Access</span>
          </DialogTitle>
          <DialogDescription>
            Scan this QR code with your phone to access the mobile recording interface
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center space-y-4 p-4">
          <div className="bg-white p-4 rounded-lg border">
            <canvas 
              ref={canvasRef} 
              width={size} 
              height={size}
              className="block"
            />
          </div>
          <div className="text-center text-sm text-gray-600 max-w-xs">
            <p className="font-medium mb-1">Use your phone to record audio</p>
            <p>Same features as desktop with touch-optimized interface</p>
          </div>
          <div className="text-xs text-gray-500 text-center break-all">
            {url}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}