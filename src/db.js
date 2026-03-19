import Dexie from 'dexie';

export const db = new Dexie('PicoMartDB');

db.version(1).stores({
    products: '++id, barcode, name, boughtPrice, mrp, prp, stock',
    sales: '++id, date, totalMRP, totalPRP, totalSaved, totalAmount, totalProfit, paymentType'
});

db.version(2).stores({
    products: '++id, barcode, name, boughtPrice, mrp, prp, stock',
    vegetables: '++id, name, boughtPricePerKg, mrpPerKg, prpPerKg, stockKg',
    sales: '++id, date, totalMRP, totalPRP, totalSaved, totalAmount, totalProfit, paymentType'
});

db.version(3).stores({
    products: '++id, barcode, name, boughtPrice, mrp, prp, stock',
    vegetables: '++id, name, boughtPricePerKg, mrpPerKg, prpPerKg, stockKg',
    sales: '++id, date, totalMRP, totalPRP, totalSaved, totalAmount, totalProfit, paymentType',
    settings: 'id'
});

db.version(4).stores({
    products: '++id, barcode, name, boughtPrice, mrp, prp, stock',
    vegetables: '++id, name, boughtPricePerKg, mrpPerKg, prpPerKg, stockKg',
    sales: '++id, date, totalMRP, totalPRP, totalSaved, totalAmount, totalProfit, paymentType',
    settings: 'id',
    members: 'phone, name, points'
});

// Auto-seed default settings
db.on('populate', () => {
    db.settings.add({
        id: 1,
        storeName: 'PICO',
        tagline: 'PICO MART VAZHAVATTA',
        footerText: 'Thank You. Please Visit Again.',
        printWidth: '80mm',
        logoBase64: '',
        useExternalScanner: true
    });
});
