import electronInstaller from 'electron-winstaller';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function buildInstaller() {
    console.log('Building installer...');
    try {
        await electronInstaller.createWindowsInstaller({
            appDirectory: path.join(__dirname, 'dist-app', 'Pico Mart-win32-x64'),
            outputDirectory: path.join(__dirname, 'dist-installer'),
            authors: 'Pico Mart',
            exe: 'Pico Mart.exe',
            description: 'Pico Mart Desktop Application',
            setupExe: 'PicoMartInstaller.exe',
            noMsi: true
        });
        console.log('Installer successfully created in dist-installer directory!');
    } catch (e) {
        console.log(`Failed to create installer: ${e.message}`);
    }
}

buildInstaller();
