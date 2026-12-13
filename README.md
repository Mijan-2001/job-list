# job-list

Simple job table built with HTML, CSS and JavaScript. Deployed on Vercel, data stored in Neon (free Postgres).

## Run locally
```
npm install
npm i -g vercel
cp .env.example .env     # then put your real DATABASE_URL inside
vercel dev
```

## Deploy
1. Push to GitHub.
2. Import the repo in Vercel.
3. Add the environment variable `DATABASE_URL` (your Neon connection string), then deploy.
