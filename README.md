# Nova — Animated Login Website (Render ready)

UI base: [Public-UI-Elements](https://github.com/silasdev-ke/Public-UI-Elements) (Dark Animated Login & Register Form), upgraded with landing page, working backend auth aur dashboard.

## Features
- Landing page + animated glass login/register popup
- Real auth: bcrypt password hashing, JWT httpOnly cookie, rate limiting
- Protected `/dashboard`, logout, "remember me"
- Fully responsive

## Local run
```bash
npm install
npm start
# http://localhost:3000
```

## Render par deploy (free)
1. Ye folder GitHub repo me push karo.
2. render.com → **New +** → **Blueprint** (render.yaml auto-detect hoga) ya **Web Service**.
   - Web Service use karo to: Build `npm install`, Start `npm start`
   - Environment variable: `JWT_SECRET` = koi bhi lamba random string
3. Deploy dabao — URL mil jayega.

> **Note:** Render free plan ka filesystem temporary hota hai — redeploy/restart par `data/users.json` reset ho sakta hai.
> Permanent users chahiye to Render Disk (paid) lagao (`DATA_DIR=/var/data`) ya MongoDB/Postgres use karo.

## Customize
- Naam/branding: `public/index.html` me "Nova" replace karo
- Colors: `public/assets/css/style.css` ke top ke `:root` variables
- Background: `public/assets/imgs/bg.jpg`
