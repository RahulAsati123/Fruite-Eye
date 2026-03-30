# 📱 Deploy FruitEye to Your Phone

## ✅ Quick Option: Build and Deploy to Netlify (No Account Setup Needed)

### Step 1: Build the App
```bash
cd /Users/rahulasati/Desktop/fruiteye
npm run build
```

### Step 2: Deploy to Netlify Drop
1. Go to: https://app.netlify.com/drop
2. Drag and drop the `dist` folder from your project
3. Get instant HTTPS URL (works on phone!)

---

## 🚀 Alternative: Use ngrok (Requires Free Account)

### Step 1: Sign Up for ngrok
1. Go to: https://dashboard.ngrok.com/signup
2. Create free account (takes 30 seconds)

### Step 2: Get Your Auth Token
1. Go to: https://dashboard.ngrok.com/get-started/your-authtoken
2. Copy your authtoken

### Step 3: Configure ngrok
```bash
ngrok config add-authtoken YOUR_TOKEN_HERE
```

### Step 4: Start Tunnel
```bash
ngrok http 3000
```

You'll get a URL like: `https://abc123.ngrok.io`

---

## 📡 Current Local Network Access

Your app is already accessible on your local network:

**URL:** `http://10.60.9.69:3000`

**Requirements:**
- Both devices on same WiFi
- May not work for camera (needs HTTPS)

---

## 🎯 Recommended: Netlify Drop (Easiest)

This is the fastest way to get your app online with HTTPS:

1. **Build:** `npm run build`
2. **Visit:** https://app.netlify.com/drop
3. **Drag:** The `dist` folder
4. **Done:** Get instant HTTPS URL!

No signup, no configuration, just works! 🎉

---

## 📝 Environment Variables

**Important:** Before deploying, make sure your `.env` file has the API key:

```env
VITE_API_KEY=AIzaSyBqOe7nacR9LJF-vZpbxMSnWt0aSk3rMTM
```

For Netlify, you'll need to add this as an environment variable in their dashboard after deployment.

---

## 🔧 Troubleshooting

### Camera not working?
- Ensure you're using HTTPS (not HTTP)
- Allow camera permissions in browser
- Try Chrome or Safari on mobile

### Build fails?
```bash
# Clean install
rm -rf node_modules package-lock.json
npm install
npm run build
```

---

**Choose your preferred method and let me know if you need help!** 🚀
