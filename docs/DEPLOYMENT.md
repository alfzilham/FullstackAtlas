# Deployment

Vite uses `/FullstackAtlas/` as its base path. React Router uses hash URLs so browser refreshes do not require server route fallback. The workflow runs lint, formatting, unit and browser checks, builds static assets, tests the production preview, then uploads `dist` to GitHub Pages. Set the repository Pages source to GitHub Actions. A successful local preview does not establish that the GitHub Pages deployment succeeded; check the remote workflow and live site after pushing.
