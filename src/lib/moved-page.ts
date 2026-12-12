// The writing pages moved from /writings/ to /writing/. GitHub Pages can't redirect on the server,
// so each old address is a tiny page that forwards to the new one, keeping any #tag=… in the link.
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

export function movedPage(to: string) {
  const url = `${BASE}${to}`;
  const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<title>Writing — 강주영</title>
<link rel="canonical" href="${url}">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url=${url}">
<script>location.replace(${JSON.stringify(url)} + location.search + location.hash)</script>
</head>
<body><a href="${url}">${url}</a></body>
</html>
`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
