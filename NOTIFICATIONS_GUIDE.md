# Time-Aware Notifications Feature 🔔

## Overview
FruitEye now includes **intelligent time-aware notifications** to help you track your fruits and reduce food waste through timely reminders.

## Features

### 1. **Automatic Fruit Tracking**
- Every fruit scan is automatically saved with timestamp
- Tracks fruit type, freshness percentage, and scan date
- Stores up to 50 recent scans locally

### 2. **Smart Expiry Predictions**
Based on freshness percentage and fruit type:
- **Fresh Apples**: 7 days shelf life
- **Fresh Bananas**: 5 days shelf life  
- **Fresh Oranges**: 10 days shelf life
- Adjusted based on current freshness (90%+ = full shelf life)

### 3. **Time-Aware Alerts**

#### A. Expiry Reminders
- Notifies you **1 day before** predicted expiry
- Example: "Check your apples - scanned 6 days ago!"

#### B. Inactivity Reminders
- If you haven't scanned fruits in **3 days**, you'll get a reminder
- Example: "Scan your fruits - it's been 3 days since your last check!"
- Only sends once per day to avoid spam

### 4. **Automatic Scheduling**
- Notifications run in the background
- Checks every hour for due alerts
- No manual intervention needed

## How It Works

### Permission Request
On first launch, FruitEye will request notification permission:
- **Allow**: Full notification features enabled ✅
- **Block**: App works normally, but no alerts ❌

### Notification Indicator
Look for the bell icon in the top-right corner:
- 🔔 **Green "Active"**: Notifications enabled
- 🔕 **Gray "Off"**: Notifications disabled

### Data Storage
All data is stored **locally** on your device:
- Uses browser's `localStorage`
- No cloud sync or external servers
- Privacy-focused design
- Automatically clears records older than 30 days

## Technical Details

### Notification Timing
```
Scan Date: Day 0
↓
Predicted Expiry: Day 7 (for fresh apples at 90% freshness)
↓
Notification Sent: Day 6 (1 day before expiry)
```

### Freshness-Based Shelf Life
```javascript
Freshness ≥ 90%  → Full shelf life (e.g., 7 days for apples)
Freshness 75-89% → 70% of shelf life (e.g., 5 days)
Freshness 50-74% → 40% of shelf life (e.g., 3 days)
Freshness < 50%  → 1 day (consume immediately)
```

### Background Processing
- Checks run every **60 minutes**
- Minimal battery impact
- Only processes when browser is open

## Usage Tips

### Best Practices
1. **Scan fruits immediately** after purchase for accurate tracking
2. **Allow notifications** for full benefit
3. **Check the app** when you receive alerts
4. **Rescan fruits** if you notice changes in freshness

### Privacy
- All data stays on your device
- No tracking or analytics
- No internet connection required for notifications
- Can clear data anytime via browser settings

## Troubleshooting

### Not Receiving Notifications?
1. Check the bell icon - should show "Active"
2. Verify browser notification permissions
3. Ensure browser is open (notifications don't work when browser is closed)
4. Check browser console for errors

### How to Reset?
Clear browser data for the site:
1. Open browser settings
2. Clear site data for FruitEye
3. Refresh the page
4. Re-allow notifications when prompted

## Future Enhancements
- [ ] Push notifications (work even when browser is closed)
- [ ] Customizable reminder timing
- [ ] Weekly waste reduction reports
- [ ] Shopping list generation based on consumption patterns
- [ ] Family/household sharing

## Technical Implementation

### Files Modified
- `services/notificationService.ts` - Core notification logic
- `App.tsx` - Integration and UI updates

### Key Functions
```typescript
initializeNotificationSystem()  // Setup on app load
saveScanRecord()               // Track each scan
checkAndSendNotifications()    // Process due alerts
checkInactivityReminder()      // Send 3-day reminder
```

### Browser Compatibility
- ✅ Chrome/Edge (Desktop & Mobile)
- ✅ Firefox (Desktop & Mobile)
- ✅ Safari (Desktop & Mobile iOS 16.4+)
- ❌ Older browsers without Notification API

---

**Enjoy smarter fruit management with FruitEye! 🍎🍌🍊**
