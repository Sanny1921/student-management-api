# Student Management System - Frontend

React + Vite single-page app for the Student Management System API.

## Run locally

1. Start the backend (`../backend`, port 4000). The dev server proxies `/api` to it.
2. `npm install`
3. `npm run dev` and open the printed URL.

## Build

`npm run build` outputs static files to `dist/`. For a deployment where the API
is on a different origin, set the backend URL at build time:

```
VITE_API_URL=https://your-backend.example.com npm run build
```

Session is stored in localStorage and re-validated against `/api/auth/me` on load.
