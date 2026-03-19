import React, { useEffect } from 'react';
import { Html5QrcodeScanner, Html5QrcodeSupportedFormats } from 'html5-qrcode';

export default function CameraScanner({ onScan, onClose }) {
    useEffect(() => {
        const scanner = new Html5QrcodeScanner("reader", {
            qrbox: { width: 250, height: 250 },
            fps: 10,
            rememberLastUsedCamera: true
        }, false);

        scanner.render(
            (decodedText) => {
                if (scanner) {
                    scanner.clear().catch(console.error);
                }

                // Play sound if possible
                try {
                    const audio = new Audio('https://www.soundjay.com/buttons/beep-07a.mp3');
                    audio.play().catch(() => { });
                } catch (e) { }
                onScan(decodedText);
            },
            (err) => {
                // ignore continuous errors
            }
        );

        return () => {
            if (scanner) {
                scanner.clear().catch(e => {
                    // Sometimes it throws an error if already cleared via scan match
                });
            }
        };
    }, [onScan]);

    return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 2000, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ background: 'white', padding: 16, borderRadius: 12, width: '90%', maxWidth: 400 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <h3 style={{ margin: 0, color: 'black' }}>Scan Barcode</h3>
                    <button className="btn" onClick={onClose} style={{ background: 'var(--danger)', color: 'white', padding: '4px 12px' }}>Close</button>
                </div>
                <div id="reader" style={{ width: '100%', color: 'black' }}></div>
            </div>
        </div>
    );
}
