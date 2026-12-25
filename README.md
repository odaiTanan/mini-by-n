# Mini by N

this is the insta 
https://www.instagram.com/mini_by_n/

## Deployment

The app runs independently on Vercel and uses its own Supabase project for
authentication and portfolio data.

1. Import this repository into Vercel and use the **TanStack Start** framework preset.
2. Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL`, and
   `SUPABASE_PUBLISHABLE_KEY` in Vercel. The browser variables must use the publishable
   key; never put a service-role key in browser variables.
3. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` for
   administrator image uploads, plus `VITE_WHATSAPP_NUMBER` if the default number should
   be changed.
4. Ensure the Supabase project has the SQL migrations from `drizzle/migrations` applied
   in order. Existing portfolio images are served as static files from `public`.
5. In Supabase Authentication, create and confirm `admin@nbites.com`; it receives the
   administrator role automatically. The administration page is available at `/admin`.

## Development

You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).
Set the environment variables from `.env.example` in `.env`, then run:

```sh
npm i
npm run dev
```
