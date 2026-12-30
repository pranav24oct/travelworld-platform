# TravelWorld — Full-Stack Travel Booking Platform

A modern, responsive Travel and Tourism Platform built with **React**, **Tailwind CSS**, **Node.js**, **Express**, **MongoDB**, and **Leaflet / OpenStreetMap**, featuring server-side adapters for real-time Flights, Hotels, Indian Trains, Currency Conversion, Maps, Weather, Notifications, and Razorpay Payments.

## Live Demo Video (Interviewer Walkthrough)

![TravelWorld Demo Preview](docs/travelworld-demo.gif)

- **Watch / Download Full HD MP4 (`1280×720`)**: [TravelWorld Demo Video (MP4)](docs/travelworld-demo.mp4) · [GitHub Release Asset (v1.0.0)](https://github.com/pranav24oct/travelworld-platform/releases/download/v1.0.0/travelworld-demo.mp4)
- **Highlights shown**:
  - `00:00` — Homepage hero search, popular destinations & group categories
  - `00:20` — 20 curated destinations (10 India + 10 International) with filters
  - `00:26` — Kashmir detail page with **live Open-Meteo 5-day weather forecast** & map
  - `00:40` — 13 all-inclusive packages across 10 group styles
  - `00:46` — Smart Trip Planner (`Delhi → Bali` day-by-day itinerary & expense breakdown)
  - `00:53` — Live Flights, Indian Trains & Hotels provider adapter architecture
  - `01:06` — Refunds & Support request/tracking workflow + Admin Console

## Key Features

- **Discovery & Inspiration**: Homepage with hero search, **20 curated destinations** (10 India + 10 International), Best Places to Explore, Photo Gallery with lightbox, About Us, Contact Us (MongoDB enquiries), FAQs, and floating TravelWorld Assistant.
- **All-Inclusive Trip Packages**: **13 packages across 10 categories** — Family, Couple, Friends, Solo, Business, Corporate, Adventure, Weekend, Religious, and Student — with 10-point service breakdowns, inclusions/exclusions, optional add-ons, filters, and live group cost calculation.
- **Smart Trip Planning**:
  - Smart Trip Planner (day-by-day itinerary, hidden gems, budget breakdown, save & print).
  - Custom Trip Builder (multi-city, hotel/transport/meal tiers, activities, target budget).
  - Smart Budget Calculator (stacked expense breakdown & savings tips).
  - Best Time to Travel (current month highlights, seasons, weather notes, festivals).
  - Interactive Trip Map (Leaflet + OpenStreetMap with destinations, POIs, **15 airport/railway hubs**, route polyline, and haversine distance).
- **Real-Time Provider Adapters (`/live-search`, `/api/live/*`)**:
  - **Flights (`flightService` + `amadeusAdapter`)**: One-way, round-trip, multi-city, adults/children/infants, cabins, airline/price/stops filters, fare revalidation, and TTL caching.
  - **Hotels (`hotelService` + `amadeusAdapter`)**: City/IATA search, check-in/out, rooms, guests, room categories, cancellation policies, availability revalidation, plus documented slots for Hotelbeds / Booking.com Demand / Expedia Rapid.
  - **Indian Trains & PNR (`trainService`)**: Station/date/class search (`SL`, `3A`, `2A`, `1A`, `CC`, `EC`, `2S`) and 10-digit PNR tracker. **Never scrapes IRCTC** or invents availability — provides official IRCTC & Indian Railways PNR handoff links until an authorized partner API is configured.
  - **Currency (`currencyService`)**: Frankfurter ECB public exchange-rate API with TTL cache and transparent fallback.
- **Booking, Payments & Invoices**:
  - Idempotent booking creation (`idempotencyKey`), unique refs (`TW-`/`TWF-`/`TWH-`/`TWT-`), booking lookup by ref + email, cancellation requests, and printable/downloadable invoices (`/bookings/:ref/invoice`).
  - Official **Razorpay** backend integration (Orders, HMAC SHA256 verification, Webhooks, Refunds). Returns honest `credentials_required` when keys are unset — **no fake charges or fake confirmations**.
- **User Account & Groups**:
  - Registration/login (JWT + bcrypt), email verification tokens, forgot/reset password, Saved Travellers CRUD, Wishlist Destinations, Favourite Hotels & Flights, Notifications Inbox, Saved Smart Trips, and Group Trip Management (invite codes, RSVP tracking, shared itinerary & expense splitting).
- **Protected Admin & Operations Console (`/admin`)**:
  - Verified paid revenue vs. estimated pipeline, bookings by vertical, external provider ref & PNR updates, Razorpay refund trigger, **API Health & Provider Error Logs (`ProviderLog`)**, **User Management**, destination/package/hotel/transport management, support tickets, and review moderation.

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router v6, Lucide React, Leaflet
- **Backend**: Node.js, Express, Mongoose, JWT, bcryptjs, Helmet, CORS, Express Rate Limit
- **Database**: MongoDB

## Environment Variables (`server/.env`)

Copy `server/.env.example` to `server/.env` and configure:

- **Core**: `PORT`, `CLIENT_URL`, `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DEMO_USER_EMAIL`, `DEMO_USER_PASSWORD`, `CACHE_TTL_SECONDS`
- **Live Flights & Hotels**: `AMADEUS_CLIENT_ID`, `AMADEUS_CLIENT_SECRET`, `AMADEUS_ENV` (`test` or `production`)
- **Optional Hotel Alt.**: `HOTELBEDS_API_KEY`, `HOTELBEDS_SECRET`
- **Indian Trains (Authorized Partner Only)**: `RAILWAY_PARTNER_NAME`, `RAILWAY_API_BASE_URL`, `RAILWAY_API_KEY`
- **Razorpay Payments**: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- **Weather / Maps / FX**: `OPENWEATHER_API_KEY`, `GOOGLE_MAPS_API_KEY`, `CURRENCY_API_BASE_URL`
- **SMTP Email**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` *(install `nodemailer` in `server/` when enabling outbound SMTP)*

## Setup & Running Locally

1. Install dependencies:
   ```powershell
   npm run install:all
   ```
2. Ensure MongoDB is running (`Start-Service MongoDB` on Windows).
3. Seed/upsert all 20 destinations, 13 packages, seasonal picks, and demo users:
   ```powershell
   npm run seed
   ```
4. Start the backend (`http://localhost:5000`):
   ```powershell
   npm run dev:server
   ```
5. Start the frontend (`http://localhost:5173`):
   ```powershell
   npm run dev:client
   ```

## Demo Accounts (Local Seed)

- **Traveler**: `traveler@travelworld.example` / `TravelUser@2026`
- **Admin**: `admin@travelworld.example` / `AdminTravel@2026`

*(Change all seed passwords and `JWT_SECRET` before deploying to production.)*

## Key REST API Groups

- `/api/health`
- `/api/auth` — register, login, verify-email, forgot-password, reset-password, me, wishlist, travellers, favourites, notifications
- `/api/destinations` & `/api/packages`
- `/api/live` — flights (search/revalidate/airports), hotels (search/revalidate), trains (search/pnr), currency (rates/convert), maps/config, integrations/status
- `/api/bookings` — create (idempotent), my, track/:ref, :ref/invoice, :ref/cancel, :ref/payment-order, :ref/verify-payment, webhooks/razorpay
- `/api/planner` — generate, saved CRUD, seasonal
- `/api/groups` — create, join, participants, rsvp, expenses, itinerary
- `/api/reviews`, `/api/search` (enquiries, newsletter, assistant, map-data)
- `/api/admin` — overview, logs, users, bookings/refund, CRUD for catalog (Admin JWT required)
