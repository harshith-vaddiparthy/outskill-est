# EST for Outskill learners

This Studio CRM codebase was created for Outskill learners. Use it to explore the app, follow along with the session, and build your own version.

## Run locally

Install Node.js and npm, then run

```sh
git clone https://github.com/harshith-vaddiparthy/outskill-est.git
cd outskill-est
npm install
cp .env.example .env
```

Fill in both sets of variables in `.env` with your own Supabase project ID, URL and publishable key. Keep private keys out of all VITE_ variables. Start the app with `npm run dev` and open the URL Vite prints. Run tests with `npm test`.

## License

[MIT](LICENSE)

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS
