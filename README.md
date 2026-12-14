# Cool Login — Animated Bear Login Website (Render ready)

Base: [DawerRaza/Cool-Animate-Login](https://github.com/DawerRaza/Cool-Animate-Login) (Flutter app) ka Rive bear character,
yahan **web version** me convert kiya gaya hai (Rive web runtime) + real backend auth + dashboard.

## Bear kya karta hai
- Email/name likhte waqt aankhon se text follow karta hai
- Password focus par aankhein band (hands up)
- Login success par celebrate, galat details par sad animation

## Local run
```bash
npm install
npm start      # http://localhost:3000
```

## Render par deploy
1. Folder ko GitHub repo me push karo
2. Render → New + → Blueprint (render.yaml) ya Web Service (Build: `npm install`, Start: `npm start`)
3. Env var `JWT_SECRET` = lamba random string (Blueprint me auto-generate hota hai)

> Render free plan par filesystem temporary hota hai, restart par `data/users.json` reset ho sakta hai.
> Permanent users ke liye Render Disk (`DATA_DIR=/var/data`) ya MongoDB/Postgres use karo.
