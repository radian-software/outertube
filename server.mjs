import https from "https";
import process from "process";
import stream from "stream/promises";
import url from "url";

import express from "express";
import fetch from "node-fetch";

const app = express();

app.use(express.json());

app.get("/", (_req, res) => {
  res.sendFile("static/index.html", { root: process.cwd() });
});

app.use(express.static("static/assets"));

async function doProxy(req, res, next, url, opts) {
  try {
    const proxyRes = await fetch(url, {
      agent: new https.Agent({ family: 6 }),
      ...opts,
    });
    res.status(proxyRes.status);
    res.set(Object.fromEntries(proxyRes.headers.entries()));
    res.removeHeader("X-Powered-By");
    res.removeHeader("Content-Encoding");
    await stream.pipeline(proxyRes.body, res);
  } catch (err) {
    next(err);
  }
}

app.get("/proxy", async (req, res, next) => {
  await doProxy(
    req,
    res,
    next,
    decodeURIComponent(req.query.url),
    req.query.opts && JSON.parse(decodeURIComponent(req.query.opts)),
  );
});

app.post("/proxy", async (req, res, next) => {
  await doProxy(req, res, next, req.body.url, req.body.opts);
});

app.get("/204", (_req, res) => {
  res.sendStatus(204);
});

app.get("/echo", (req, res) => {
  res.send(req.query.body);
});

if (process.argv[1] === url.fileURLToPath(import.meta.url)) {
  app.listen(8000, "localhost", () => {
    console.log("Listening on http://localhost:8000...");
  });
}
