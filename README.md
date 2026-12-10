# Paris Bánh Mì Lincoln: website and owner screen (Studio 1801 proposal)

Plain HTML, CSS and JavaScript. No build step.

## Pages
- `index.html`: customer website. Menu board, pickup ordering with a printed ticket, office tray requests, visit info.
- `owner.html`: "The Counter", the owner screen. Live tickets, stock counts that switch items to Sold out on the website, a sold-out switch per item, tray requests, a locked "Head office" view (switch stores, sales, stock, petty cash, daily checks; values hidden on purpose to tease the multi-store plan), and an app-fee estimate.
- `terms.html`, `privacy.html`: drafts for the owner to review.

## How the demo works
Orders, trays and stock are saved in the visitor's own browser (localStorage). Open the website and the owner screen in the same browser to watch an order arrive. Nothing is sent anywhere. "Reset preview data" on the owner screen starts over.

## Deploy
Vercel: framework preset Other, no build command, no output directory.

## Facts and sources (checked December 2026)
- Address, phone, hours: parisbanhmilincoln.com. Mon to Sat 10 AM to 8 PM, Sun 10 AM to 6 PM. 1701 Pine Lake Rd, Suite 7, Lincoln, NE 68512. (531) 350-6021.
- Menu items and prices: the store's public DoorDash listing. App prices are usually marked up, so swap in counter prices before launch.
- Tray deal: "Buy 5 Get 1 FREE Bánh Mì Bundle (6 sandwiches)", from $69.50, same listing.
- DoorDash delivery commission of 15%, 25% or 30% by plan: merchants.doordash.com/pricing.
- Stock numbers and the two "Sample ticket" orders are invented placeholders and are labelled as samples.

## Before launch
- Get the owner's OK for the logo and photos, and host them in this repo (they are linked from the shop's Squarespace and Menufy pages for now).
- Paris Bánh Mì is a franchise. Check with the owner whether the franchise agreement controls websites, ordering or branding.
- Replace localStorage with a shared database, add card payment through the shop's own account, and add text alerts.

## Homepage images
The dish photos in `assets/img/` (`*-w.webp` whole, `*-x.webp` opened up) are AI-generated stand-ins
(FLUX 3.1 via Vercel AI Gateway), not the shop's food. Replace them with real photos of the Lincoln
menu before launch so customers see what they will actually get.

## Delivery (Uber Direct, test mode)
Serverless functions in `api/` call Uber Direct. `delivery-test.html` is a staff/developer page for trying them.
- `POST /api/quote`: fee and ETA for an address (free).
- `POST /api/dispatch`: staff only, sends a driver for a quote.
- `GET /api/delivery?id=`: live status. `POST /api/delivery {id, action:"cancel"}`: staff only.
- Vercel settings: `UBER_CUSTOMER_ID`, `UBER_CLIENT_ID`, `UBER_CLIENT_SECRET`, `STAFF_PIN`. Add them for Production and Preview.
- Test mode is the default: Uber's Robo Courier plays the driver, nobody is sent or charged. Real drivers only if `UBER_LIVE=1` and `STAFF_PIN` is set.
- Pickup address and phone default to the Lincoln store and a placeholder phone. Override with `PICKUP_*` settings once the owner confirms.
- Day to day use is the Delivery tab on `owner.html`. Delivery records are kept in this browser only, like tickets, until there is a shared database.

## Owner panel
`owner.html` follows the Don Jose owner panel layout (sidebar, big title, stat cards, order lanes) in the homepage colours.
Online orders, Delivery, Office trays, Menu (prices and sold out, with a live preview of the site), Stock, Hours, Customers, Reports, App fees, and a locked Head office view.
Sample orders and tray requests are labelled as samples; "Reset demo" puts them back.
Delivery: customers can pick Delivery at checkout on the website (live Uber fee shown). Those orders land on the owner panel's Delivery board with name, phone and address filled in, get a live Uber price, and are sent and tracked from there. Phone orders and pickup tickets can be added to the board by hand.
Driver tracking: /api/delivery returns Uber's driver, store and customer coordinates; the owner panel polls it every 8 seconds while open and draws them on an OpenStreetMap map. Delivery also has tips, a fee limit, optional auto-send, a driver-arriving alert with bag check, photo proof, History with costs and CSV, and Delivery settings. All of this lives in the browser until there is a shared database; production should add Uber webhooks so tracking works with the panel closed.
Delivery extras: free delivery over an amount, a delivery area (ZIPs, highest fee, longest trip) checked at checkout, booked delivery times (website time picker, phone form, or "Schedule delivery" on a confirmed office tray; the driver is sent at door time minus Uber's trip time), customer texts (api/notify.js sends three fixed messages through Twilio once TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM and STAFF_PIN are set; until then each text is one tap from the owner's phone), and problem reports with refund, remake or credit.
