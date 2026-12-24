# Foodie

Foodie is a modern restaurant discovery and food delivery monorepo focused on **Bhubaneswar** (Patia, Saheed Nagar, Jaydev Vihar, Nayapalli, Kharvel Nagar, Khandagiri). Customers can browse nearby kitchens and full menus on one page, search by live GPS/address, apply promo codes, save favourites, chat with the AI concierge, and track orders live.

## Start locally

```bash
npm install
npm run dev
# open http://localhost:3000
```

Run tests with `npm test` and `python3 -B -m unittest discover -s services/ai/tests -v`. Build with `npm run build`.

## Key routes

- **Customer storefront:** `/` (Zomato-inspired Bhubaneswar delivery view + unified restaurants & full menu explorer)
- **Kitchens & full menu:** `/restaurants`, `/restaurants/[slug]`
- **Bag, checkout & tracking:** `/cart`, `/checkout`, `/tracking/[id]`
- **Favourites & customer labs:** `/favourites`, `/foodie-tools`
- **Separate operations consoles:** `/admin`, `/restaurant`, `/delivery`
- **Nest API health probe:** `http://localhost:4000/health`

Set `FOODIE_API_URL=http://localhost:4000/api/v1/orders` to forward Next.js checkout orders to the NestJS API (wired automatically in `docker-compose.yml`).

## Docs

- [ARCHITECTURE.md](ARCHITECTURE.md)
- [API.md](API.md)
- [DATABASE.md](DATABASE.md)
