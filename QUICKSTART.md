# 🚀 Quick Setup Guide

## Option 1: Automated Setup (Recommended)

### For macOS/Linux:
```bash
# 1. Install dependencies
npm install

# 2. Set up environment variables
cp .env.example .env
# Edit .env with your Supabase credentials

# 3. Start development server
npm run dev
```

### For Windows (PowerShell):
```powershell
# 1. Install dependencies
npm install

# 2. Set up environment variables
Copy-Item .env.example .env
# Edit .env with your Supabase credentials

# 3. Start development server
npm run dev
```

## Option 2: Manual Setup

1. **Install Node.js**
   - Download from https://nodejs.org (use LTS version)
   - Verify installation: `node --version` and `npm --version`

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Set up Supabase**
   - Go to https://supabase.com and create an account
   - Create a new project
   - Run the SQL from `supabase-schema.sql` in the SQL Editor
   - Get your Project URL and anon key from Settings → API

4. **Configure Environment**
   - Copy `.env.example` to `.env`
   - Add your Supabase credentials:
     ```
     VITE_SUPABASE_URL=https://your-project.supabase.co
     VITE_SUPABASE_ANON_KEY=your-anon-key-here
     ```

5. **Start the App**
   ```bash
   npm run dev
   ```

6. **Access the App**
   - Open http://localhost:5173 in your browser
   - Sign up for an account
   - Start tracking your books!

## 📋 Checklist

Before running the app, make sure you have:

- [ ] Node.js 18+ installed
- [ ] Supabase account created
- [ ] Supabase project created
- [ ] SQL schema executed in Supabase
- [ ] `.env` file created with correct credentials
- [ ] Dependencies installed (`npm install`)

## 🎯 First Time Setup

1. **Create your Supabase project** (5 minutes)
   - Sign up at supabase.com
   - Click "New Project"
   - Name it "wh40k-books" (or whatever you prefer)
   - Choose a region and set a database password
   - Wait for it to initialize

2. **Set up the database** (2 minutes)
   - Go to SQL Editor in Supabase dashboard
   - Copy-paste the entire contents of `supabase-schema.sql`
   - Click "Run"
   - You should see "Success" messages

3. **Get your API keys** (1 minute)
   - Go to Project Settings → API
   - Copy the Project URL
   - Copy the anon/public key
   - These are what you'll put in your `.env` file

4. **Configure the app** (2 minutes)
   ```bash
   cp .env.example .env
   # Open .env in your text editor and paste your credentials
   ```

5. **Install and run** (2 minutes)
   ```bash
   npm install
   npm run dev
   ```

That's it! The app should open automatically in your browser at http://localhost:5173

## 🆘 Common Issues

### "Cannot find module '@supabase/supabase-js'"
**Solution:** Run `npm install`

### "Missing Supabase environment variables"
**Solution:** 
- Make sure `.env` file exists in the root directory
- Check that variables start with `VITE_`
- Restart the dev server after creating/editing `.env`

### "Failed to create account" or "Error signing in"
**Solution:**
- Check that your SQL schema was executed correctly
- Verify your Supabase project is active
- Check browser console for specific error messages

### Port 5173 already in use
**Solution:** 
- Close other Vite/React apps
- Or change the port in `vite.config.ts`

## 📞 Need Help?

- Check the full README.md for detailed documentation
- Visit Supabase docs: https://supabase.com/docs
- Check the browser console for error messages

---

**For the Emperor!** ⚔️ Now go track those books!
