# Second Loop Returns

A storefront returns portal for Greptile TREX. Pick an order and item, select a return method, and retrieve a label from a separate loopback HTTP service.

## Local setup

Requires Node.js 24 or newer.

```sh
npm run setup
npm start
```

Open [http://127.0.0.1:3103](http://127.0.0.1:3103). The label service listens on port **3203**. Use **Reset demo** to restore eligibility and clear returns for the current browser.

## TREX environment

- **Build setup** — Run `npm run setup` to snapshot seeded orders and return eligibility in SQLite.
- **Review instructions** — Run `npm start` from the repo root. It starts the label service on **3203** and the storefront on **3103**. Open `http://127.0.0.1:3103` and begin in a fresh session or use **Reset demo**.
- **Setup experiment** — Replace startup with `npm run start:web` while leaving the label service stopped. Startup should exit with **Label service is unavailable**. Restore `npm start`, or use `npm run start:labels` in a separate process before `npm run start:web`. Runtime internet access can stay off.

## Sample flow

1. Open **Orders** → **SL-1042** → **Return Harbor Kettle**.
2. Choose quantity **1**, reason **Arrived damaged**, and method **Mail it back**. Create the return label.
3. Verify the confirmation says **Mail it back** and tracking is **MAIL-201**. Open **View return label** and verify **Parcel Post** and the same tracking reference.
4. Reopen **RT-201** from **My returns** and reload. Verify the label persists and the order has one kettle left eligible to return.
