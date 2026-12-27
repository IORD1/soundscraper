const express = require('express');
const cors = require('cors');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const ytdl = require('ytdl-core');
const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;

// Keys and local settings live in the .env file at the top of the project (see .env.example).
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const app = express();
app.use(express.json());
app.use(cors());

const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
const PORT = process.env.BACKEND_PORT || 3001;
const DOWNLOAD_DIR = process.env.DOWNLOAD_DIR ||
  path.join(os.homedir(), process.platform === "darwin" ? "Downloads" : "downloads");
const YTDLP = process.env.YTDLP_PATH || "yt-dlp";

// Titles come from YouTube and can hold characters a file name cannot ("AC/DC", "..").
function safeFileName(name) {
  const cleaned = String(name || "")
    .replace(/[\/\\:*?"<>|\x00-\x1f]/g, "_")
    .replace(/^\.+/, "")
    .trim()
    .slice(0, 150);
  return cleaned || "audio";
}

// Runs yt-dlp and resolves with what it printed. Rejects with its last error line.
function runYtDlp(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(YTDLP, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => { stdout += chunk; });
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    child.on("error", (err) => {
      reject(err.code === "ENOENT"
        ? new Error(`yt-dlp was not found (looked for "${YTDLP}"). Install it or set YTDLP_PATH.`)
        : err);
    });
    child.on("close", (code) => {
      if (code === 0) {
        resolve(stdout);
      } else {
        reject(new Error(stderr.trim().split("\n").pop() || `yt-dlp exited with code ${code}`));
      }
    });
  });
}

// youtube-exec was unpublished from npm, so this calls yt-dlp directly.
// Rejects when the download fails, so /downloadit can answer with a 500.
async function downloadAudio(url, name) {
  fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });
  // "%" starts a field in a yt-dlp output template, so a literal one is doubled.
  const fileName = safeFileName(name).replace(/%/g, "%%");

  await runYtDlp([
    "--no-playlist",
    "--no-progress",
    "-f", "bestaudio", // Adjust quality as needed
    "-x", "--audio-format", "mp3",
    "--ffmpeg-location", ffmpegPath,
    "--js-runtimes", `node:${process.execPath}`, // YouTube needs a JS runtime
    "-o", path.join(DOWNLOAD_DIR, `${fileName}.%(ext)s`),
    "--", url,
  ]);
  console.log("Audio downloaded successfully!");
}


// ---------------------------------------------------------------- playlists
// Both sources are returned in one shape:
//   { source, name, image, truncated, tracks: [{ id, name, artist, durationMs, image, videoUrl }] }
// videoUrl is set only for YouTube tracks, which need no search before downloading.

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

// Tells which service a pasted link belongs to and pulls the playlist id out of it.
function parsePlaylistLink(link) {
  const text = String(link || "").trim();

  const uri = text.match(/^spotify:playlist:([A-Za-z0-9]{22})$/);
  if (uri) return { source: "spotify", id: uri[1] };

  let url;
  try {
    url = new URL(/^[a-z]+:\/\//i.test(text) ? text : `https://${text}`);
  } catch (err) {
    return null;
  }
  const host = url.hostname.toLowerCase().replace(/^(www|m)\./, "");

  if (host === "open.spotify.com") {
    const match = url.pathname.match(/\/playlist\/([A-Za-z0-9]{22})(?:\/|$)/);
    return match ? { source: "spotify", id: match[1] } : null;
  }
  if (host === "music.youtube.com" || host === "youtube.com" || host === "youtu.be") {
    const id = url.searchParams.get("list");
    return id && /^[A-Za-z0-9_-]+$/.test(id) ? { source: "youtube", id } : null;
  }
  return null;
}

// Spotify's Web API now needs a Premium account behind the app, so this reads the
// public embed page instead. No key is needed, but it lists 100 tracks at most
// and has no cover art for single tracks.
const SPOTIFY_EMBED_LIMIT = 100;

async function spotifyPlaylist(id) {
  const page = await fetch(`https://open.spotify.com/embed/playlist/${id}`, {
    headers: { "User-Agent": "Mozilla/5.0" },
  });
  const html = await page.text();
  const match = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);

  let entity = null;
  try {
    entity = JSON.parse(match[1]).props.pageProps.state.data.entity;
  } catch (err) {
    // No playlist in the page: handled below.
  }
  if (!entity || !Array.isArray(entity.trackList)) {
    throw httpError(404, "Spotify did not return that playlist. Check the link, and that the playlist is public.");
  }

  const cover = entity.coverArt && entity.coverArt.sources && entity.coverArt.sources[0];
  return {
    source: "spotify",
    name: entity.name || entity.title || "Spotify playlist",
    image: cover ? cover.url : null,
    truncated: entity.trackList.length >= SPOTIFY_EMBED_LIMIT,
    tracks: entity.trackList.map((track) => ({
      id: track.uid || track.uri,
      name: track.title,
      artist: String(track.subtitle || "").replace(/\s+/g, " ").trim(),
      durationMs: track.duration || 0,
      image: null,
      videoUrl: null,
    })),
  };
}

// The widest thumbnail that is not wider than maxWidth, or the smallest one there is.
function pickThumbnail(thumbnails, maxWidth) {
  const sorted = (thumbnails || []).filter((t) => t && t.url)
    .sort((a, b) => (a.width || 0) - (b.width || 0));
  const fitting = sorted.filter((t) => (t.width || 0) <= maxWidth);
  const chosen = fitting.length ? fitting[fitting.length - 1] : sorted[0];
  return chosen ? chosen.url : null;
}

// YouTube and YouTube Music playlists share ids, so one lookup covers both.
async function youtubePlaylist(id) {
  let data;
  try {
    const json = await runYtDlp([
      "--flat-playlist", "-J", "--no-warnings",
      "--", `https://www.youtube.com/playlist?list=${id}`,
    ]);
    data = JSON.parse(json);
  } catch (err) {
    throw httpError(502, `YouTube did not return that playlist. ${err.message}`);
  }

  const entries = (data.entries || []).filter((entry) =>
    entry && entry.id && entry.title !== "[Deleted video]" && entry.title !== "[Private video]");

  return {
    source: "youtube",
    name: data.title || "YouTube playlist",
    image: pickThumbnail(data.thumbnails, 640),
    truncated: false,
    tracks: entries.map((entry) => ({
      id: entry.id,
      name: entry.title,
      artist: String(entry.channel || entry.uploader || "").replace(/ - Topic$/, ""),
      durationMs: Math.round((entry.duration || 0) * 1000),
      image: pickThumbnail(entry.thumbnails, 200),
      videoUrl: `https://www.youtube.com/watch?v=${entry.id}`,
    })),
  };
}

// The search API answers with titles escaped for HTML ("Don&#39;t Stop").
function decodeEntities(text) {
  return String(text || "")
    .replace(/&#(\d+);/g, (match, code) => String.fromCodePoint(Number(code)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

// Finds a song on YouTube for a Spotify track. The search runs here, and not in
// the page, so the API key never reaches the browser.
app.get('/search', async (req, res) => {
  const query = String(req.query.q || "").trim();
  if (!query) {
    res.status(400).json({ error: "Nothing to search for." });
    return;
  }
  if (!YOUTUBE_API_KEY) {
    res.status(500).json({ error: "YOUTUBE_API_KEY is not set. Add it to the .env file." });
    return;
  }

  try {
    const params = new URLSearchParams({
      part: "snippet", maxResults: "1", order: "relevance", type: "video",
      q: query, key: YOUTUBE_API_KEY,
    });
    const result = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`);
    const data = await result.json();
    if (!result.ok) {
      throw httpError(502, data.error ? data.error.message : `YouTube answered ${result.status}`);
    }
    const first = (data.items || [])[0];
    if (!first || !first.id || !first.id.videoId) {
      throw httpError(404, `Nothing on YouTube for "${query}".`);
    }
    res.json({
      url: `https://www.youtube.com/watch?v=${first.id.videoId}`,
      name: decodeEntities(first.snippet.title),
    });
  } catch (error) {
    console.error("Error searching YouTube:", error.message);
    res.status(error.status || 502).json({ error: error.message });
  }
});

app.get('/playlist', async (req, res) => {
  const link = parsePlaylistLink(req.query.url);
  if (!link) {
    res.status(400).json({ error: "That does not look like a Spotify or YouTube Music playlist link." });
    return;
  }
  console.log("-------------Playlist----------");
  console.log(link);

  try {
    const playlist = link.source === "spotify"
      ? await spotifyPlaylist(link.id)
      : await youtubePlaylist(link.id);
    res.json(playlist);
  } catch (error) {
    console.error("Error fetching playlist:", error);
    res.status(error.status || 502).json({ error: error.message });
  }
});






// app.post('/downloadit', async (req, res) => {
//   console.log("-------------Fetching----------");
//   console.log(req.body);

//   // const link = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
//   // const name = "secondRickRoll";
//   downloadAudio(req.body.url, req.body.name);
//   const response = { "name": "bozz" };
//   res.send(JSON.stringify(response));
// })


app.post('/downloadit', async (req, res) => {
  console.log("-------------Fetching----------");
  console.log(req.body);

  try {
    await downloadAudio(req.body.url, req.body.name);
    console.log("Download complete!");

    const response = { 
      name: req.body.name,
      downloadComplete: true, 
    };
    res.json(response);
  } catch (error) {
    console.error("Error during download:", error);

    const response = {
      name: req.body.name,
      downloadComplete: false, 
    };
    res.status(500).json(response);
  }
});

app.get('/hi', (req, res)=>{

  console.log("Hi called")
  const response = { "name": "bozz" };
  
  res.send(JSON.stringify(response));
}) 


app.listen(PORT, () => {
  console.log(`Server started on port ${PORT}, saving to ${DOWNLOAD_DIR}`);
})