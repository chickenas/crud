# CRUD Template

A simple, framework-agnostic CRUD starter you can reuse in any project.

## What it includes

- Create, read, update, and delete flow
- Editable field configuration in one place
- Search/filter input
- Express REST API
- MongoDB persistence layer
- Clean, responsive UI with no build step

## How to adapt it

Edit the top of [app.js](app.js) and change:

- `entityName` and `entityNamePlural`
- The `fields` array

The frontend talks to the same-origin API route at `/api/items`. If you want a different resource name, update `RESOURCE_PATH` in [app.js](app.js) and the matching route in [server.js](server.js).

The Express server exposes standard REST routes:

- `GET /api/items` to list records
- `POST /api/items` to create a record
- `PUT /api/items/:id` to update a record
- `DELETE /api/items/:id` to delete a record

## How to use it

1. Install dependencies with `npm install`.
2. Create or edit [`.env`](.env) to set `PORT` and `MONGODB_URI`.
3. Start the server with `npm start`.
4. Open `http://localhost:3000` in your browser.

The server serves the frontend files and the API from the same app, so the UI and backend stay in sync.
