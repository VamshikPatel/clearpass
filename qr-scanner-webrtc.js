/**
 * ClearPass — WebRTC Live Camera & Image QR Scanner
 * Uses navigator.mediaDevices.getUserMedia + BarcodeDetector / jsQR fallback
 */

(function (global) {
  class ClearPassQRScanner {
    constructor() {
      this.stream = null;
      this.rafId = null;
      this.running = false;
      this.facingMode = 'environment';
      this.videoEl = null;
      this.canvasEl = document.createElement('canvas');
      this.ctx = this.canvasEl.getContext('2d', { willReadFrequently: true });
      this.barcodeDetector = null;

      if (typeof global.BarcodeDetector !== 'undefined') {
        try {
          this.barcodeDetector = new global.BarcodeDetector({ formats: ['qr_code'] });
        } catch (e) {
          this.barcodeDetector = null;
        }
      }
    }

    isSupported() {
      return Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    }

    async start(videoEl, onDetect, onError) {
      this.stop();
      this.videoEl = videoEl;

      if (!this.isSupported()) {
        if (onError) onError('WebRTC camera API requires HTTPS or localhost.');
        return false;
      }

      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: this.facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        });
      } catch (err) {
        // Fallback to any available webcam if environment constraint fails on laptop
        try {
          this.stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        } catch (fallbackErr) {
          if (onError) onError(fallbackErr.message || 'Camera permission denied or no camera detected.');
          return false;
        }
      }

      this.videoEl.srcObject = this.stream;
      this.videoEl.setAttribute('playsinline', 'true');
      await this.videoEl.play();
      this.running = true;

      const scanFrame = async () => {
        if (!this.running || !this.videoEl) return;

        if (this.videoEl.readyState >= 2 && this.videoEl.videoWidth > 0) {
          const w = this.videoEl.videoWidth;
          const h = this.videoEl.videoHeight;
          this.canvasEl.width = w;
          this.canvasEl.height = h;
          this.ctx.drawImage(this.videoEl, 0, 0, w, h);

          let rawValue = null;

          // 1. Try native BarcodeDetector first if supported
          if (this.barcodeDetector) {
            try {
              const codes = await this.barcodeDetector.detect(this.canvasEl);
              if (codes && codes.length > 0 && codes[0].rawValue) {
                rawValue = codes[0].rawValue;
              }
            } catch (e) {}
          }

          // 2. Fallback to pure-JS jsQR (works in Brave, Firefox, Safari, Chrome)
          if (!rawValue && typeof global.jsQR === 'function') {
            try {
              const imageData = this.ctx.getImageData(0, 0, w, h);
              const decoded = global.jsQR(imageData.data, w, h, { inversionAttempts: 'attemptBoth' });
              if (decoded && decoded.data) {
                rawValue = decoded.data;
              }
            } catch (e) {}
          }

          if (rawValue) {
            this.stop();
            if (onDetect) onDetect(rawValue);
            return;
          }
        }

        if (this.running) {
          this.rafId = requestAnimationFrame(scanFrame);
        }
      };

      this.rafId = requestAnimationFrame(scanFrame);
      return true;
    }

    async switchCamera(videoEl, onDetect, onError) {
      this.facingMode = this.facingMode === 'environment' ? 'user' : 'environment';
      return this.start(videoEl, onDetect, onError);
    }

    stop() {
      this.running = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (this.stream) {
        this.stream.getTracks().forEach(track => track.stop());
        this.stream = null;
      }
      if (this.videoEl) {
        this.videoEl.srcObject = null;
      }
    }

    // Decode a QR code from an uploaded image file (PNG/JPG/WebP)
    decodeImageFile(file) {
      return new Promise((resolve, reject) => {
        if (!file) return reject(new Error('No file selected'));
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = async () => {
            this.canvasEl.width = img.width;
            this.canvasEl.height = img.height;
            this.ctx.drawImage(img, 0, 0, img.width, img.height);

            if (this.barcodeDetector) {
              try {
                const codes = await this.barcodeDetector.detect(this.canvasEl);
                if (codes && codes.length > 0 && codes[0].rawValue) {
                  return resolve(codes[0].rawValue);
                }
              } catch (e) {}
            }

            if (typeof global.jsQR === 'function') {
              const imageData = this.ctx.getImageData(0, 0, img.width, img.height);
              const decoded = global.jsQR(imageData.data, img.width, img.height, { inversionAttempts: 'attemptBoth' });
              if (decoded && decoded.data) return resolve(decoded.data);
            }

            reject(new Error('No valid QR code found in image.'));
          };
          img.onerror = () => reject(new Error('Failed to load image file.'));
          img.src = reader.result;
        };
        reader.onerror = () => reject(new Error('Failed to read file.'));
        reader.readAsDataURL(file);
      });
    }
  }

  global.ClearPassQRScanner = ClearPassQRScanner;
})(typeof window !== 'undefined' ? window : globalThis);
