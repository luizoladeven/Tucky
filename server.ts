import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = parseInt(process.env.PORT || "3000", 10);
const distDir = path.join(__dirname, "dist");
const publicDir = path.join(__dirname, "public");

// Custom static middleware for SEO files
app.get("/sitemap.xml", (req, res) => {
  res.type("application/xml");
  res.sendFile(path.join(publicDir, "sitemap.xml"));
});

app.get("/robots.txt", (req, res) => {
  res.type("text/plain");
  res.sendFile(path.join(publicDir, "robots.txt"));
});

// Serve public and dist
app.use(express.static(publicDir));
app.use(express.static(distDir));

app.get("*", (req, res) => {
  const indexHtml = path.join(distDir, "index.html");
  if (fs.existsSync(indexHtml)) {
    res.sendFile(indexHtml);
  } else {
    res.send("<!DOCTYPE html><html><head><title>Tucky</title></head><body><h1>Tucky</h1></body></html>");
  }
});

app.listen(port, "0.0.0.0", () => {
  console.log("Tucky server running on port " + port);
});
