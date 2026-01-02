# Warhammer 40K Book Tracker - Full Stack Application

A comprehensive book tracking application for your Warhammer 40K collection, built with React, TypeScript, and Supabase.

## 🚀 Features

### Authentication
- ✅ User registration and login
- ✅ Secure password authentication
- ✅ Session management
- ✅ Email verification

### Book Management
- ✅ Add, edit, and delete books
- ✅ Track reading status (Unread, Reading, Completed)
- ✅ Organize by series, category, and timeline
- ✅ Character tracking
- ✅ Personal notes and ratings
- ✅ Page progress tracking

### Visualization
- ✅ Grid view with advanced filtering
- ✅ Network graph visualization of series relationships
- ✅ Real-time statistics dashboard
- ✅ Category filtering and search

### Data & Sync
- ✅ Cloud storage with Supabase
- ✅ Real-time synchronization across devices
- ✅ Automatic data backups
- ✅ Row-level security

## 📋 Prerequisites

- Node.js 18+ and npm/yarn
- A Supabase account (free tier works great!)
- Git (optional, for version control)

## 🛠️ Setup Instructions

### Step 1: Supabase Project Setup

1. **Create a Supabase account**
   - Go to [https://supabase.com](https://supabase.com)
   - Sign up for a free account

2. **Create a new project**
   - Click "New Project"
   - Give it a name (e.g., "wh40k-books")
   - Set a strong database password
   - Choose a region close to you
   - Wait for the project to finish setting up (~2 minutes)

3. **Run the database schema**
   - Go to the SQL Editor in your Supabase dashboard
   - Copy the contents of `supabase-schema.sql`
   - Paste it into the SQL Editor
   - Click "Run" to create all tables, policies, and functions

4. **Get your API credentials**
   - Go to Project Settings → API
   - Copy your `Project URL` and `anon public` key
   - You'll need these for the next step

### Step 2: Local Development Setup

1. **Clone or download this project**
   ```bash
   # If you have the files locally, navigate to the directory
   cd wh40k-book-tracker
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   # Copy the example env file
   cp .env.example .env
   
   # Edit .env and add your Supabase credentials:
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   - Navigate to `http://localhost:5173`
   - You should see the authentication screen!

### Step 3: Create Your First Account

1. Click "Sign Up"
2. Enter your email and a secure password
3. Check your email for the confirmation link (check spam folder)
4. Click the confirmation link
5. Sign in to your account
6. Start adding books! 🎮⚔️

## 📁 Project Structure

```
wh40k-book-tracker/
├── src/
│   ├── App.tsx              # Main application component
│   ├── supabaseClient.ts    # Supabase configuration
│   └── main.tsx             # Application entry point
├── public/
├── supabase-schema.sql      # Database schema
├── .env.example             # Environment variables template
├── package.json             # Dependencies and scripts
├── vite.config.ts           # Vite configuration
└── README.md                # This file
```

## 🔧 Configuration Files Needed

### vite.config.ts
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
});
```

### tsconfig.json
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

### index.html
```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Warhammer 40K Book Tracker</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

### src/main.tsx
```typescript
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
```

## 🎨 Key Features Explained

### Real-time Sync
Books automatically sync across all your devices. Add a book on your phone, see it instantly on your desktop!

### Row-Level Security
Your books are private - only you can see and modify your collection. Supabase handles all the security.

### Network Visualization
See how your books connect through series, characters, and timelines in an interactive graph.

### Offline-First Design
The app caches data locally, so you can browse your collection even without internet (updates sync when you reconnect).

## 📊 Database Schema

### Books Table
- `id`: UUID (Primary Key)
- `user_id`: UUID (Foreign Key to auth.users)
- `title`, `author`: Text fields
- `series`, `series_number`: Optional series info
- `category`, `timeline`: Organization fields
- `characters`: Array of character names
- `status`: unread | reading | completed
- `notes`: Personal notes
- `pages_read`, `total_pages`: Progress tracking
- `rating`: 1-5 stars
- `date_started`, `date_completed`: Reading dates
- `created_at`, `updated_at`: Timestamps

## 🚢 Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Go to [https://vercel.com](https://vercel.com)
3. Import your GitHub repository
4. Add environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Deploy!

### Deploy to Netlify

1. Build the project: `npm run build`
2. Deploy the `dist` folder to Netlify
3. Add environment variables in Netlify settings

## 🔐 Security Notes

- Never commit your `.env` file to git
- The `anon` key is safe to use in the frontend
- Row-level security ensures users can only access their own data
- Always use environment variables for sensitive data

## 🐛 Troubleshooting

### "Missing Supabase environment variables"
- Make sure your `.env` file is in the root directory
- Check that variable names match exactly: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
- Restart the dev server after creating/modifying `.env`

### "Failed to fetch books"
- Check your Supabase project is running
- Verify your API credentials are correct
- Check the browser console for specific error messages

### Email confirmation not arriving
- Check spam folder
- Make sure you're using the correct email
- In Supabase dashboard, go to Authentication → Settings and verify email confirmation is enabled

## 🎯 Future Enhancements

- [ ] Book cover images via URL or upload
- [ ] Reading goals and progress tracking
- [ ] Import/export collection data
- [ ] Social features - share collections with friends
- [ ] Mobile app (React Native)
- [ ] Reading statistics and charts
- [ ] Book recommendations based on collection
- [ ] Integration with Goodreads or similar APIs

## 📝 License

This project is open source and available for personal use.

## 🙏 Acknowledgments

- Built with React, TypeScript, and Vite
- Backend powered by Supabase
- Icons from Lucide React
- Inspired by the grim darkness of the far future

---

## For the Emperor! ⚔️

Happy tracking, and may your collection grow ever larger in service to the Imperium!
