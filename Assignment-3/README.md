# Assignment 3 – Inventory and Data Management System

Node.js + Express + MongoDB (Mongoose) + dotenv.

## Setup
1. Install and start MongoDB locally (or use a MongoDB Atlas URI).
2. `npm install`
3. Edit `.env` if needed (`PORT`, `MONGO_URI`).
4. (Optional) `npm run seed` – inserts 12 sample products.
5. `npm start` – server runs at http://localhost:5000

## Project structure
```
config/db.js                  MongoDB connection
models/Product.js             Schema + validation + stockValue virtual
controllers/productController.js
routes/productRoutes.js
middleware/                   errorHandler, validateObjectId, validateStock
seed.js                       Sample data
server.js
```

## Endpoints
| Method | URL | Description |
|---|---|---|
| POST | /api/products | Create product (201) |
| GET | /api/products | List with filter / sort / pagination |
| GET | /api/products/:id | Get one product |
| PUT | /api/products/:id | Update product details |
| PATCH | /api/products/:id/stock | Body `{ "change": 10 }` restock, `{ "change": -3 }` sale |
| DELETE | /api/products/:id | Delete product |
| GET | /api/products/low-stock | Items where quantity <= reorderLevel (aggregation) |
| GET | /api/products/summary | Category-wise summary (aggregation) |

### Query parameters for GET /api/products
`category`, `supplier`, `search` (name), `minPrice`, `maxPrice`, `inStock=true|false`,
`sort=price,-name` (fields: name, sku, category, price, quantity, createdAt, updatedAt),
`page` (default 1), `limit` (default 10, max 100).

Example: `/api/products?category=Electronics&minPrice=500&sort=-price&page=1&limit=5`

### Sample POST body
```json
{ "name": "Gel Pen Pack of 15", "sku": "STNY-PN-713", "category": "Stationery",
  "price": 120, "quantity": 40, "reorderLevel": 20, "supplier": "Cello Pens" }
```

## Error handling
Centralized handler returns: 400 (validation / bad id / insufficient stock),
404 (not found), 409 (duplicate SKU), 500 (server error).
