# Deployment Guide

## Backend on Render / Railway
1. Set root directory to `backend`.
2. Build command: `npm install`.
3. Start command: `npm start`.
4. Add environment variables:
   - `PORT=5000`
   - `MONGO_URI=<MongoDB Atlas URI>`
   - `JWT_SECRET=<strong secret>`
   - `JWT_EXPIRES_IN=7d`
   - `CLIENT_URL=<frontend URL>`
   - `OWNER_ADMIN_EMAIL=sivasakthivelpalanisamy11@gmail.com`
   - `OWNER_ADMIN_PASSWORD=<strong owner admin password>`
   - `EXPOSE_RESET_TOKEN=false` (keep false in production)
   - Optional SMS: `ENABLE_SMS`, `SMS_GATEWAY_USERNAME`, `SMS_GATEWAY_PASSWORD`, `SMS_GATEWAY_BASE_URL`, `SMS_GATEWAY_APP_URL`, `SMS_GATEWAY_APP_METHOD`, `SMS_GATEWAY_APP_API_KEY`, `SMS_GATEWAY_APP_DEVICE_ID`
   - Optional Razorpay: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`

## Frontend on Vercel
1. Set root directory to `frontend`.
2. Build command: `npm run build`.
3. Output directory: `dist`.
4. Add env:
   - `VITE_API_URL=<backend-public-url>/api`
5. `vercel.json` is configured for React Router rewrite.

## Post Deployment
1. Run backend seed one time:
   - `npm run seed` inside backend service shell.
2. Login with:
   - `OWNER_ADMIN_EMAIL`
   - `OWNER_ADMIN_PASSWORD`
3. Immediately change admin credentials via settings/user management.
