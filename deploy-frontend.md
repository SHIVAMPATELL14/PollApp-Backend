# 🚀 Frontend Deployment to Vercel

## Quick Deploy Steps

1. **Install Vercel CLI**
   ```bash
   npm i -g vercel
   ```

2. **Login to Vercel**
   ```bash
   vercel login
   ```

3. **Deploy from client directory**
   ```bash
   cd client
   vercel --prod
   ```

4. **Set Environment Variable**
   - Go to Vercel Dashboard → Your Project → Settings → Environment Variables
   - Add: `VITE_API_URL` = `https://your-backend-domain.railway.app`
   - Redeploy after setting env var

5. **Update CORS in backend**
   - Replace `https://your-frontend-domain.vercel.app` in `src/app.js` with your actual Vercel domain

## Alternative: Deploy via GitHub

1. Push code to GitHub
2. Connect repo to Vercel
3. Set environment variables in Vercel dashboard
4. Auto-deploy on push

## Your Vercel URL will be:
`https://your-project-name.vercel.app`
