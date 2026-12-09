const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { MongoClient } = require('mongodb');

const home = fs.readFileSync(path.join(__dirname, 'home.html'), 'utf8');
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const priceFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => entities[character]);
}

function sendPage(response, status, html) {
  response.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  response.end(html);
}

function resultsPage(content) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Search Results</title>
</head>
<body>
  <h1>Search Results</h1>
  ${content}
  <p><a href="/">Search again</a></p>
</body>
</html>`;
}

function createApp(companies) {
  return http.createServer(async (request, response) => {
    const url = new URL(request.url, 'http://localhost');

    if (request.method !== 'GET') {
      response.setHeader('Allow', 'GET');
      return sendPage(response, 405, resultsPage('<p>Use the search form to make a request.</p>'));
    }
    if (url.pathname === '/') return sendPage(response, 200, home);
    if (url.pathname !== '/process') {
      return sendPage(response, 404, resultsPage('<p>Page not found.</p>'));
    }

    const query = (url.searchParams.get('q') || '').trim();
    const type = url.searchParams.get('type');
    if (!query || query.length > 100 || !['name', 'ticker'].includes(type)) {
      return sendPage(response, 400, resultsPage('<p>Choose a search type and enter 1–100 characters.</p>'));
    }

    try {
      const filter = type === 'ticker' ? { ticker: query.toUpperCase() } : { name: query };
      const matches = await companies.find(filter, {
        collation: { locale: 'en', strength: 2 },
        projection: { _id: 0, name: 1, ticker: 1, price: 1 }
      }).toArray();

      console.log(`Search by ${type}: ${JSON.stringify(query)} (${matches.length} matches)`);
      console.table(matches);

      const rows = matches.map(company => `<tr>
        <td>${escapeHtml(company.name)}</td>
        <td>${escapeHtml(company.ticker)}</td>
        <td>${priceFormat.format(company.price)}</td>
      </tr>`).join('');

      const content = matches.length
        ? `<p>Matches for ${escapeHtml(query)}</p>
           <table>
             <thead><tr><th>Company</th><th>Ticker</th><th>Price</th></tr></thead>
             <tbody>${rows}</tbody>
           </table>`
        : `<p>No companies matched ${escapeHtml(query)}.</p>`;
      sendPage(response, 200, resultsPage(content));
    } catch (error) {
      console.error('Database search failed:', error.name);
      sendPage(response, 503, resultsPage('<p>The database is unavailable. Try again shortly.</p>'));
    }
  });
}

if (require.main === module) {
  if (!process.env.MONGODB_URI) {
    console.error('Set MONGODB_URI before starting the app.');
    process.exit(1);
  }

  const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  const companies = client.db('Stock').collection('PublicCompanies');
  const port = Number(process.env.PORT || 3000);
  createApp(companies).listen(port, '0.0.0.0', () => {
    console.log(`Stock ticker app listening on port ${port}.`);
  });
}

module.exports = { createApp };
