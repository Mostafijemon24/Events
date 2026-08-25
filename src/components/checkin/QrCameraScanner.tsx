"use client";

import { useEffect, useRef, useState } from "react";

type BarcodeDetectorLike = {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
};

export function QrCameraScanner({
  onDetect,
  onClose,
}: {
  onDetect: (value: string) => void;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const onDetectRef = useRef(onDetect);
  const [error, setError] = useState("");
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const last = useRef("");

  useEffect(() => {
    onDetectRef.current = onDetect;
  }, [onDetect]);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    const Detector = (window as unknown as { BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike }).BarcodeDetector;

    async function start() {
      setError("");
      try {
        streamRef.current?.getTracks().forEach((t) => t.stop());
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facing } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        if (!Detector) {
          setError("This browser cannot decode QR from the camera. Paste the code below or try Chrome / Edge / Safari 17+.");
          return;
        }
        const detector = new Detector({ formats: ["qr_code"] });
        const tick = async () => {
          if (cancelled || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            const value = codes[0]?.rawValue?.trim();
            if (value && value !== last.current) {
              last.current = value;
              onDetectRef.current(value);
            }
          } catch {
            /* frame not ready */
          }
          timer = window.setTimeout(tick, 220);
        };
        tick();
      } catch (err) {
        const name = err instanceof DOMException ? err.name : "";
        if (name === "NotAllowedError") setError("Camera permission was denied. Use manual entry.");
        else if (name === "NotFoundError") setError("No camera is available on this device. Use manual entry.");
        else setError("Could not start the camera. Use manual entry.");
      }
    }

    void start();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [facing]);

  return (
    <div>
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        style={{ width: "100%", borderRadius: 10, background: "#0f1319", aspectRatio: "4 / 3", objectFit: "cover" }}
      />
      {error && <div style={{ color: "var(--error)", fontSize: 12, fontWeight: 600, marginTop: 8 }}>{error}</div>}
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <button type="button" className="btn-ghost" onClick={() => setFacing((f) => (f === "environment" ? "user" : "environment"))}>
          Switch camera
        </button>
        <button type="button" className="btn-ghost" onClick={onClose}>
          Close camera
        </button>
      </div>
    </div>
  );
}
