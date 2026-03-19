export const playBeep = () => {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, ctx.currentTime); // 800Hz beep freq

        gainNode.gain.setValueAtTime(0.1, ctx.currentTime); // Volume

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 0.15); // Duration of 0.15s
    } catch (err) {
        console.error("Audio beep failed", err);
    }
};
