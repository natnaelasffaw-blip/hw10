# Part 2 — Stock Ticker Lookup

Use Node.js 22 or newer. The app searches the 13 companies loaded by Part 1 into `Stock.PublicCompanies` in MongoDB Atlas.

1. Run `npm ci`.
2. Create a local `.env` and set `MONGODB_URI` to the Atlas connection string. Keep the file private.
3. Run `npm start` and open http://localhost:3000.

The home page sends a GET request to `/process`. The server looks up the name or ticker and displays all matches on the page and in the terminal. The prices come from the CSV loaded in Part 1.

| Search by | Input | Expected |
| --- | --- | --- |
| Company name | Blizzard | Blizzard |
| Company name | Harry and David | Harry and David |
| Company name | Whole Foods | Whole Foods |
| Stock ticker | AAPL | Apple Inc. |
| Stock ticker | GOOG | Alphabet Inc. and Google |
| Stock ticker | AMZ | No matches |
| Stock ticker | AMZN | Whole Foods and Amazon |

For hosting, use a Node.js web service with `npm ci` as the build command and `npm start` as the start command. Set `MONGODB_URI` in the host's environment variable settings and allow the host's outbound IPs in Atlas. The app uses the host's `PORT`. Submit the working public URL and a brief demo video link.
