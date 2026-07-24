# Properties API — Test Cases

Base URL: `http://localhost:5000`

Run the server first (`npm start` / whatever the dev script is) before running these.

---

## 1. Health check

```bash
curl -i http://localhost:5000/api/health
```
**Expected:** `200`, `{"status":"ok", ...}` confirming DB connectivity.

---

## 2. GET /api/properties — search & pagination

### 2.1 Default search (no filters)
```bash
curl -i "http://localhost:5000/api/properties"
```
**Expected:** `200`, `total`, `limit: 20`, `offset: 0`, and a `results` array of properties.

### 2.2 Custom pagination
```bash
curl -i "http://localhost:5000/api/properties?limit=3&offset=0"
```
**Expected:** `200`, `results` array with exactly 3 items.

### 2.3 Filter by city
```bash
curl -i "http://localhost:5000/api/properties?city=Beverly%20Hills&limit=2"
```
**Expected:** `200`, all `results[].L_City` equal `"Beverly Hills"`.

### 2.4 Filter by price range
```bash
curl -i "http://localhost:5000/api/properties?minPrice=500000&maxPrice=1000000&limit=5"
```
**Expected:** `200`, every result's `L_SystemPrice` between 500000 and 1000000.

### 2.5 Filter by beds and baths
```bash
curl -i "http://localhost:5000/api/properties?beds=3&baths=2&limit=5"
```
**Expected:** `200`, results matching the bed/bath filters.

### 2.6 Invalid limit (too high)
```bash
curl -i "http://localhost:5000/api/properties?limit=200"
```
**Expected:** `400`, `{"error":"limit must be an integer between 1 and 100"}`

### 2.7 Invalid limit (zero)
```bash
curl -i "http://localhost:5000/api/properties?limit=0"
```
**Expected:** `400`, same limit error.

### 2.8 Invalid offset (negative)
```bash
curl -i "http://localhost:5000/api/properties?offset=-5"
```
**Expected:** `400`, `{"error":"offset must be an integer greater than or equal to 0"}`

### 2.9 minPrice greater than maxPrice
```bash
curl -i "http://localhost:5000/api/properties?minPrice=900000&maxPrice=500000"
```
**Expected:** `400`, `{"error":"minPrice cannot be greater than maxPrice"}`

### 2.10 Non-numeric price
```bash
curl -i "http://localhost:5000/api/properties?minPrice=abc"
```
**Expected:** `400`, `{"error":"minPrice must be a non-negative integer"}`

### 2.11 Empty city value
```bash
curl -i "http://localhost:5000/api/properties?city="
```
**Expected:** `400`, `{"error":"city must be a non-empty string"}`

---

## 3. GET /api/properties/:id — single property

### 3.1 Valid ID, property exists
```bash
curl -i "http://localhost:5000/api/properties/1118422731"
```
**Expected:** `200`, full property object with `L_ListingID: "1118422731"`.

### 3.2 Valid ID, property does not exist
```bash
curl -i "http://localhost:5000/api/properties/1000000"
```
**Expected:** `404`, `{"error":"No property found with listingID 1000000"}`

### 3.3 Invalid ID — contains letters
```bash
curl -i "http://localhost:5000/api/properties/abc123"
```
**Expected:** `400`, `{"error":"listingID must be 1-10 digits"}`

### 3.4 Invalid ID — too long (11+ digits)
```bash
curl -i "http://localhost:5000/api/properties/123456789012"
```
**Expected:** `400`, `{"error":"listingID must be 1-10 digits"}`

### 3.5 Invalid ID — special characters
```bash
curl -i "http://localhost:5000/api/properties/12%2334"
```
**Expected:** `400`, `{"error":"listingID must be 1-10 digits"}`

---

## 4. GET /api/properties/:id/openhouses — open houses for a listing

### 4.1 Valid ID, property has open houses
```bash
curl -i "http://localhost:5000/api/properties/1077426281/openhouses"
```
**Expected:** `200`, array with at least one open house record (`OpenHouseDate`, `OH_StartTime`, `OH_EndTime`, etc.).

### 4.2 Valid ID, property exists but has no open houses
```bash
curl -i "http://localhost:5000/api/properties/1118422731/openhouses"
```
**Expected:** `200`, `[]` (empty array).

### 4.3 Valid ID, property does not exist
```bash
curl -i "http://localhost:5000/api/properties/1000000/openhouses"
```
**Expected:** `404`, `{"error":"No property found with listingID 1000000"}`

### 4.4 Invalid ID format
```bash
curl -i "http://localhost:5000/api/properties/abc123/openhouses"
```
**Expected:** `400`, `{"error":"listingID must be 1-10 digits"}`

---

## Quick pass/fail checklist

| # | Case | Expected status |
|---|------|------------------|
| 2.1 | Default search | 200 |
| 2.2 | Pagination | 200 |
| 2.3 | City filter | 200 |
| 2.4 | Price range filter | 200 |
| 2.5 | Beds/baths filter | 200 |
| 2.6 | limit=200 | 400 |
| 2.7 | limit=0 | 400 |
| 2.8 | offset=-5 | 400 |
| 2.9 | minPrice > maxPrice | 400 |
| 2.10 | minPrice=abc | 400 |
| 2.11 | city="" | 400 |
| 3.1 | Existing property by ID | 200 |
| 3.2 | Non-existent property by ID | 404 |
| 3.3 | Non-numeric ID | 400 |
| 3.4 | ID too long | 400 |
| 3.5 | ID with special chars | 400 |
| 4.1 | Open houses exist | 200 |
| 4.2 | No open houses | 200 (empty array) |
| 4.3 | Property doesn't exist | 404 |
| 4.4 | Invalid ID format | 400 |
