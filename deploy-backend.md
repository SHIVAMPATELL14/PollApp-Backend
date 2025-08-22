# 🚀 Backend Deployment to Railway

## Quick Deploy Steps

1. **Create Railway Account**
   - Go to [railway.app](https://railway.app)
   - Sign up with GitHub

2. **Connect Your Repository**
   - Click "New Project"
   - Choose "Deploy from GitHub repo"
   - Select your pollApp repository

3. **Configure Environment Variables**
   - Add these in Railway dashboard:
   ```
   MONGO_URI=mongodb+srv://your-username:your-password@your-cluster.mongodb.net/pollapp
   NODE_ENV=production
   PORT=5000
   ```

4. **Deploy Settings**
   - Root Directory: `/` (root of repo)
   - Build Command: `npm install && npm run build-client`
   - Start Command: `npm start`

5. **Get Your Railway URL**
   - Railway will give you: `https://your-project-name.railway.app`
   - Update frontend's `VITE_API_URL` with this

## Alternative: Heroku

1. **Install Heroku CLI**
   ```bash
   npm i -g heroku
   ```

2. **Create Heroku App**
   ```bash
   heroku create your-poll-app-name
   ```

3. **Set Environment Variables**
   ```bash
   heroku config:set MONGO_URI="your-mongodb-connection-string"
   heroku config:set NODE_ENV="production"
   ```

4. **Deploy**
   ```bash
   git push heroku main
   ```

## Your Backend URL will be:
`https://your-project-name.railway.app` or `https://your-app-name.herokuapp.com`
