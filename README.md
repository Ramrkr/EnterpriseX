
  # Department Store Mobile App

This is a code bundle for Department Store Mobile App. The original project is available at https://www.figma.com/design/q3qqiKAVIO7XQ2ME5bWpf9/Department-Store-Mobile-App.

## Full-stack setup

### 1. Start PostgreSQL

If Docker is available on your machine:

```bash
docker compose up -d
```

### 2. Start the backend

```bash
cd backend
npm ci
npm run dev
```

The API will be available at http://localhost:5000/api.

### 3. Start the frontend

From the project root, open a separate terminal:

```bash
cd frontend
npm ci
npm run dev
```

## Deployment configuration

The frontend reads `VITE_API_BASE_URL` at build time. Include the `/api` suffix, for example `https://your-api.onrender.com/api`. Without it, the frontend uses `http://localhost:5000/api`.

The backend reads `DATABASE_URL` for its PostgreSQL connection and `PORT` for its HTTP port. The local database default matches Docker Compose.

Database tables are created at startup. Demo records are seeded by default outside production. Set `SEED_DEMO_DATA=false` to disable seeding or `SEED_DEMO_DATA=true` to explicitly enable it. Production defaults to no demo records.

For the initial hosting setup, build the frontend from `frontend` with `npm ci` followed by `npm run build` and publish `dist`. Run the backend from `backend` with `npm ci` followed by `npm start`.

## API endpoints

- GET /api/health
- GET /api/products
- POST /api/products
- PUT /api/products/:id/restock
- GET /api/customers
- POST /api/customers
- PUT /api/customers/:id
- DELETE /api/customers/:id
- GET /api/orders
- POST /api/orders
- PUT /api/orders/:id
- DELETE /api/orders/:id
- PATCH /api/orders/:id/status
- GET /api/payments
- PUT /api/payments/:orderId
  "# EnterpriseX" 
