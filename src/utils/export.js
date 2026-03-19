import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import html2canvas from 'html2canvas';

/**
 * Saves a jsPDF document either natively on Android/iOS via Share sheet, or downloads in Web.
 */
export const saveAndSharePDF = async (doc, fileName) => {
    try {
        if (Capacitor.isNativePlatform()) {
            // Get base64 string from jsPDF
            const pdfBase64 = doc.output('datauristring').split(',')[1];

            // Save to temporary cache directory
            const savedFile = await Filesystem.writeFile({
                path: fileName,
                data: pdfBase64,
                directory: Directory.Cache,
            });

            // Trigger native share sheet so user can print, send to WhatsApp, or save to Device
            await Share.share({
                title: fileName,
                text: `Here is your document: ${fileName}`,
                files: [savedFile.uri],
                dialogTitle: 'Save or Print'
            });
        } else {
            // Standard web browser download
            doc.save(fileName);
        }
    } catch (e) {
        console.error("Error exporting PDF:", e);
        alert("Could not export PDF. Make sure you granted permissions.");
    }
};

/**
 * Captures an HTML element as an Image and shares it on Android, 
 * or triggers window.print() on the web.
 * Sharing as an image allows easy printing or WhatsApp sending for receipts.
 */
export const printOrShareElement = async (elementId, fileName) => {
    try {
        if (Capacitor.isNativePlatform()) {
            const element = document.getElementById(elementId);
            if (!element) return;

            // Temporarily ensure the element is visible for capture if it was hidden
            const originalDisplay = element.style.display;
            element.style.display = 'block';

            const canvas = await html2canvas(element, { scale: 2 });
            const base64Image = canvas.toDataURL('image/png');

            element.style.display = originalDisplay;

            const base64Data = base64Image.split(',')[1];

            const savedFile = await Filesystem.writeFile({
                path: fileName + '.png',
                data: base64Data,
                directory: Directory.Cache,
            });

            await Share.share({
                title: fileName,
                text: `Here is the receipt: ${fileName}`,
                files: [savedFile.uri],
                dialogTitle: 'Print or Share Receipt'
            });
        } else {
            // On desktop/web, use standard browser print
            window.print();
        }
    } catch (e) {
        console.error("Error printing element:", e);
        alert("Could not generate receipt image.");
    }
};

/**
 * Saves and shares raw JSON data for bulk product exporting.
 */
export const saveAndShareJSON = async (jsonData, fileName) => {
    try {
        const jsonString = JSON.stringify(jsonData, null, 2);

        if (Capacitor.isNativePlatform()) {
            const base64Data = btoa(unescape(encodeURIComponent(jsonString)));
            const savedFile = await Filesystem.writeFile({
                path: fileName,
                data: base64Data,
                directory: Directory.Cache,
            });

            await Share.share({
                title: fileName,
                text: `Here is the data: ${fileName}`,
                files: [savedFile.uri],
                dialogTitle: 'Save or Share JSON File'
            });
        } else {
            const blob = new Blob([jsonString], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }
    } catch (e) {
        console.error("Error exporting JSON:", e);
        alert("Could not export JSON.");
    }
};
