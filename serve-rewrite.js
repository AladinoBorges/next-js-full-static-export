const http = require('http');
const fs = require('fs');
const path = require('path');

// Directory where Next's export places the static site
const BUILD_DIR = path.join(__dirname, 'build');
const port = process.env.PORT || 9000;

// Minimal mime map for common static assets served by Next export.
// Keep this small and explicit so a junior reader can extend it easily.
const MIME_TYPES = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.txt': 'text/plain',
};

/**
 * sendFile - read a file from disk and send it with an appropriate Content-Type.
 * This is tiny helper to keep response logic in one place.
 */
function sendFile(response, filePath) {
  fs.readFile(filePath, (error, fileBuffer) => {
    if (error) {
      // If file cannot be read for any reason, return a simple 404 text response.
      response.writeHead(404, { 'Content-Type': 'text/plain' });
      response.end('Not found');
      return;
    }

    const extension = path.extname(filePath).toLowerCase();
    const mimeType = MIME_TYPES[extension] || 'application/octet-stream';

    response.writeHead(200, { 'Content-Type': mimeType });
    response.end(fileBuffer);
  });
}

/**
 * listHtmlFiles - recursively collect every .html file under BUILD_DIR.
 * We use this list to build route patterns that represent exported pages.
 */
function listHtmlFiles(root) {
  const htmlFiles = [];

  function walk(directory) {
    const directoryEntries = fs.readdirSync(directory, { withFileTypes: true });

    for (const directoryEntry of directoryEntries) {
      const fullPath = path.join(directory, directoryEntry.name);

      if (directoryEntry.isDirectory()) {
        walk(fullPath);
      } else if (directoryEntry.isFile() && fullPath.endsWith('.html')) {
        htmlFiles.push(fullPath);
      }
    }
  }

  walk(root);

  return htmlFiles;
}

/**
 * pathToRoutePattern - convert an exported HTML file path to a matcher.
 *
 * Next's pages with brackets (e.g. [id], [...slug], [[...slug]]) become
 * simple regexes that match incoming URLs. Examples:
 *  - build/users/[id].html => regex ^users/([^/]+)/?$
 *  - build/projects/[...slug].html => regex ^projects/(.+)/?$
 *  - build/blog/[[...slug]].html => regex ^blog/(.*)/?$
 *
 * Important: this function assumes we will compare against a normalized
 * URL without leading/trailing slashes.
 */
function pathToRoutePattern(filePath) {
  // Relative path from BUILD_DIR, with POSIX separators.
  let relativePath = path.relative(BUILD_DIR, filePath).replace(/\\/g, '/');

  // Normalize: remove trailing .html and treat index.html as root of its dir.
  if (relativePath === 'index.html') relativePath = '';
  else relativePath = relativePath.replace(/\.html$/, '');
  if (relativePath.endsWith('/index')) relativePath = relativePath.slice(0, -'/index'.length);

  // Build regex segments. We will replace Next-style bracket tokens with
  // appropriate regex capture groups:
  //  - [id]      => ([^/]+)  (single segment)
  //  - [...slug] => (.+)     (one or more segments)
  //  - [[...s]]  => (.*)     (zero or more segments)
  const segments = relativePath.split('/').filter(Boolean);
  const regexSegments = segments.map((segment) => {
    if (/^\[\.\.\./.test(segment)) {
      // covers [...slug]
      return '(.+)';
    }
    if (/^\[\[\.\.\./.test(segment)) {
      // covers [[...slug]] optional catch-all
      return '(.*)';
    }
    if (/^\[.*\]$/.test(segment)) {
      // covers [id]
      return '([^/]+)';
    }
    // Static path segment: escape regex metacharacters.
    return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  });

  const patternString = '^' + (regexSegments.length ? regexSegments.join('/') : '') + '/?$';
  const regex = new RegExp(patternString);

  return { file: filePath, rel: relativePath, regex };
}

/**
 * buildRoutePatterns - index exported HTML files and derive regex patterns.
 * We run this at server start so the process knows which exported routes
 * exist and how to match incoming URLs to the corresponding HTML file.
 */
function buildRoutePatterns() {
  const files = listHtmlFiles(BUILD_DIR);
  const patterns = files.map(pathToRoutePattern);
  // Helpful log so a developer can see what was discovered at startup.
  console.log(`Indexed ${patterns.length} exported HTML files for routing.`);

  return patterns;
}

// Build the patterns once at startup. If you add new routes during
// development, re-run the build or enhance this code to re-index on change.
let ROUTE_PATTERNS = buildRoutePatterns();

/**
 * Server request handler - order of checks is intentional and simple:
 * 1) Try to match any exported route pattern (covers dynamic pages).
 * 2) Try direct file candidates: path, path.html, path/index.html.
 * 3) Fallback to root index.html so App Router client-side routes work.
 */
const server = http.createServer((request, response) => {
  try {
    // Decode and normalize incoming path (remove query string and trim slashes).
    const urlRaw = decodeURIComponent(request.url.split('?')[0] || '/');
    const normalizedPath = urlRaw.replace(/^\/+|\/+$/g, ''); // no leading/trailing slash

    // Root: serve build/index.html if present.
    if (normalizedPath === '') {
      const indexFile = path.join(BUILD_DIR, 'index.html');
      if (fs.existsSync(indexFile)) return sendFile(response, indexFile);
    }

    // 1) Match any exported HTML pattern (this covers dynamic routes).
    for (const pattern of ROUTE_PATTERNS) {
      if (pattern.regex.test(normalizedPath)) {
        return sendFile(response, pattern.file);
      }
    }

    // 2) Try common candidate files in the build output.
    const candidatePaths = [
      path.join(BUILD_DIR, normalizedPath),
      path.join(BUILD_DIR, normalizedPath + '.html'),
      path.join(BUILD_DIR, normalizedPath, 'index.html'),
    ];

    for (const candidatePath of candidatePaths) {
      if (fs.existsSync(candidatePath) && fs.statSync(candidatePath).isFile()) return sendFile(response, candidatePath);
    }

    // 3) Fallback to index.html so client-side App Router can handle the route.
    const indexFile = path.join(BUILD_DIR, 'index.html');

    if (fs.existsSync(indexFile)) return sendFile(response, indexFile);

    // If nothing exists, return a plain 404.
    response.writeHead(404, { 'Content-Type': 'text/plain' });
    response.end('Not found');
  } catch (error) {
    // Keep error responses simple so a junior dev can follow logs and errors.
    response.writeHead(500, { 'Content-Type': 'text/plain' });
    response.end('Server error');
  }
});

server.listen(port, () => {
  console.log(`Static server with rewrite running at http://localhost:${port}`);
});

module.exports = server;
