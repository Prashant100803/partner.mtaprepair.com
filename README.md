# partner.mtaprepair.com

MTap partner app for technicians. React, TypeScript, Vite and Tailwind CSS.

## Run locally

Needs Node.js 20 or newer, and the API from the `server.mtaprepair.com` repository running on port 5000.

```
npm ci
npm run dev
```

Opens on http://localhost:5175. Set `DEV_API_URL` to use an API at another address.

## Build

Set `VITE_API_URL` to the public address of the API (see `.env.example`), then:

```
npm run build
```

Upload `dist/` to any static host and make unknown paths return `index.html`.

## Shared code

`shared/` is a copy of code also used by the other two MTap sites. When you change it here, make the same
change in their repositories.
