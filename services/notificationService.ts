// Notification Service for Time-Aware Alerts

export interface FruitScanRecord {
    id: string;
    fruitType: string;
    scanDate: number; // timestamp
    freshness: number;
    predictedExpiryDays: number;
    imageData?: string;
}

// Request notification permission
export const requestNotificationPermission = async (): Promise<boolean> => {
    if (!('Notification' in window)) {
        console.log('This browser does not support notifications');
        return false;
    }

    if (Notification.permission === 'granted') {
        return true;
    }

    if (Notification.permission !== 'denied') {
        const permission = await Notification.requestPermission();
        return permission === 'granted';
    }

    return false;
};

// Send a notification
export const sendNotification = (title: string, body: string, icon?: string) => {
    if (Notification.permission === 'granted') {
        new Notification(title, {
            body,
            icon: icon || '/favicon.ico',
            badge: '/favicon.ico',
            tag: 'fruiteye-alert',
            requireInteraction: false
        });
    }
};

// Calculate predicted expiry days based on freshness
const calculateExpiryDays = (freshness: number, fruitType: string): number => {
    // Base shelf life for different fruits (in days)
    const baseShelfLife: { [key: string]: number } = {
        'freshapples': 7,
        'freshbananas': 5,
        'freshoranges': 10,
        'rottenapples': 0,
        'rottenbananas': 0,
        'rottenoranges': 0,
    };

    const base = baseShelfLife[fruitType] || 5;

    // Adjust based on freshness percentage
    if (freshness >= 90) return base;
    if (freshness >= 75) return Math.floor(base * 0.7);
    if (freshness >= 50) return Math.floor(base * 0.4);
    return 1; // Almost expired
};

// Save scan record to localStorage
export const saveScanRecord = (
    fruitType: string,
    freshness: number,
    imageData?: string
): FruitScanRecord => {
    const record: FruitScanRecord = {
        id: `scan_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        fruitType,
        scanDate: Date.now(),
        freshness,
        predictedExpiryDays: calculateExpiryDays(freshness, fruitType),
        imageData
    };

    const existingRecords = getScanRecords();
    existingRecords.push(record);

    // Keep only last 50 scans
    const recentRecords = existingRecords.slice(-50);
    localStorage.setItem('fruiteye_scans', JSON.stringify(recentRecords));

    // Schedule notification for this fruit
    scheduleNotificationForFruit(record);

    return record;
};

// Get all scan records
export const getScanRecords = (): FruitScanRecord[] => {
    const data = localStorage.getItem('fruiteye_scans');
    return data ? JSON.parse(data) : [];
};

// Clear old records (older than 30 days)
export const clearOldRecords = () => {
    const records = getScanRecords();
    const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
    const recentRecords = records.filter(r => r.scanDate > thirtyDaysAgo);
    localStorage.setItem('fruiteye_scans', JSON.stringify(recentRecords));
};

// Schedule notification for a specific fruit
const scheduleNotificationForFruit = (record: FruitScanRecord) => {
    // Calculate when to send notification (1 day before predicted expiry)
    const notificationTime = record.predictedExpiryDays > 1
        ? (record.predictedExpiryDays - 1) * 24 * 60 * 60 * 1000
        : 12 * 60 * 60 * 1000; // 12 hours if expiring soon

    const notificationData = {
        fruitId: record.id,
        scheduledFor: Date.now() + notificationTime
    };

    // Save to scheduled notifications
    const scheduled = getScheduledNotifications();
    scheduled.push(notificationData);
    localStorage.setItem('fruiteye_scheduled', JSON.stringify(scheduled));
};

// Get scheduled notifications
const getScheduledNotifications = (): Array<{ fruitId: string; scheduledFor: number }> => {
    const data = localStorage.getItem('fruiteye_scheduled');
    return data ? JSON.parse(data) : [];
};

// Check and send due notifications
export const checkAndSendNotifications = () => {
    const scheduled = getScheduledNotifications();
    const now = Date.now();
    const records = getScanRecords();

    const remaining: Array<{ fruitId: string; scheduledFor: number }> = [];

    scheduled.forEach(notification => {
        if (notification.scheduledFor <= now) {
            // Time to send notification
            const fruit = records.find(r => r.id === notification.fruitId);
            if (fruit) {
                const daysAgo = Math.floor((now - fruit.scanDate) / (24 * 60 * 60 * 1000));
                sendNotification(
                    '🍎 FruitEye Reminder',
                    `Check your ${fruit.fruitType.replace('fresh', '').replace('rotten', '')} - scanned ${daysAgo} days ago!`,
                    '/favicon.ico'
                );
            }
        } else {
            remaining.push(notification);
        }
    });

    localStorage.setItem('fruiteye_scheduled', JSON.stringify(remaining));
};

// Send periodic reminder if no scans in last 3 days
export const checkInactivityReminder = () => {
    const records = getScanRecords();
    if (records.length === 0) return;

    const lastScan = Math.max(...records.map(r => r.scanDate));
    const threeDaysAgo = Date.now() - (3 * 24 * 60 * 60 * 1000);

    if (lastScan < threeDaysAgo) {
        const lastReminderKey = 'fruiteye_last_reminder';
        const lastReminder = localStorage.getItem(lastReminderKey);
        const oneDayAgo = Date.now() - (24 * 60 * 60 * 1000);

        // Only send reminder once per day
        if (!lastReminder || parseInt(lastReminder) < oneDayAgo) {
            sendNotification(
                '🍎 FruitEye Reminder',
                "Scan your fruits - it's been 3 days since your last check!",
                '/favicon.ico'
            );
            localStorage.setItem(lastReminderKey, Date.now().toString());
        }
    }
};

// Initialize notification system
export const initializeNotificationSystem = async () => {
    const hasPermission = await requestNotificationPermission();

    if (hasPermission) {
        // Clear old records on init
        clearOldRecords();

        // Check for due notifications immediately
        checkAndSendNotifications();
        checkInactivityReminder();

        // Set up periodic checks (every hour)
        setInterval(() => {
            checkAndSendNotifications();
            checkInactivityReminder();
        }, 60 * 60 * 1000); // 1 hour
    }

    return hasPermission;
};

// Get statistics
export const getScanStatistics = () => {
    const records = getScanRecords();
    const now = Date.now();

    const last7Days = records.filter(r => now - r.scanDate < 7 * 24 * 60 * 60 * 1000);
    const freshCount = records.filter(r => r.freshness >= 75).length;
    const rottenCount = records.filter(r => r.freshness < 50).length;

    return {
        totalScans: records.length,
        scansLast7Days: last7Days.length,
        freshFruits: freshCount,
        rottenFruits: rottenCount,
        averageFreshness: records.length > 0
            ? Math.round(records.reduce((sum, r) => sum + r.freshness, 0) / records.length)
            : 0
    };
};
