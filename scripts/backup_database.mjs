#!/usr/bin/env node
/**
 * Off-site database backup script for RealLocal Hoàn Kiếm.
 *
 * Exports:
 * 1. Static verified dataset (`src/data/scrapedOwnedPlaces.json`).
 * 2. Live Firestore collections (`places`, `reviews`, `contributors`) via REST API.
 *
 * Computes SHA-256 checksum over the canonical payload, writes a local dated
 * backup snapshot under `reports/daily-security-sync/backups/`, and uploads to
 * two independent off-site servers (separate from Vercel & Firebase):
 *   - Google Drive folder: `RealLocal-HoanKiem-DB-Backups` (via `gdrive` CLI)
 *   - Private GitHub Gist: `reallocal-backup-latest.json` (via `gh gist`)
 *
 * Exits non-zero only if BOTH off-site uploads fail (or local export fails).
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const FIREBASE_CONFIG_PATH = path.join(ROOT_DIR, 'firebase-applet-config.json');
const STATIC_PLACES_PATH = path.join(ROOT_DIR, 'src', 'data', 'scrapedOwnedPlaces.json');
const BACKUP_DIR = path.join(ROOT_DIR, 'reports', 'daily-security-sync', 'backups');
const CACHE_DIR = path.join(ROOT_DIR, '.gmp_cache');
const GIST_ID_FILE = path.join(CACHE_DIR, 'backup_gist_id.txt');
const DRIVE_FOLDER_ID_FILE = path.join(CACHE_DIR, 'backup_drive_folder_id.txt');
const GIST_CANONICAL_FILE = path.join(CACHE_DIR, 'reallocal-backup-latest.json');
const DRIVE_FOLDER_NAME = 'RealLocal-HoanKiem-DB-Backups';
const FIRESTORE_COLLECTIONS = ['places', 'reviews', 'contributors'];

function getHanoiDateString(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  return formatter.format(date);
}

function getGitCommitShort() {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      cwd: ROOT_DIR,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim() || 'unknown';
  } catch {
    return 'unknown';
  }
}

function runCli(command, args) {
  if (process.platform === 'win32') {
    const resolved = execFileSync('where.exe', [command], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    })
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    const exeCandidate = resolved.find((p) => p.toLowerCase().endsWith('.exe'));
    const shimCandidate = resolved[0];
    // Prefer plugin CLI shim via cmd.exe when present (injects managed OAuth/proxy env),
    // otherwise invoke native .exe directly.
    if (shimCandidate && shimCandidate.toLowerCase().includes('agy-plugin-cli')) {
      const cmdQuote = (s) => `"${String(s).replace(/"/g, '""')}"`;
      const cmdLine = [cmdQuote(shimCandidate), ...args.map(cmdQuote)].join(' ');
      return execFileSync(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', `"${cmdLine}"`], {
        cwd: ROOT_DIR,
        encoding: 'utf8',
        windowsVerbatimArguments: true,
        stdio: ['ignore', 'pipe', 'pipe']
      });
    }
    const target = exeCandidate || shimCandidate || command;
    if (target.toLowerCase().endsWith('.cmd') || target.toLowerCase().endsWith('.bat')) {
      const cmdQuote = (s) => `"${String(s).replace(/"/g, '""')}"`;
      const cmdLine = [cmdQuote(target), ...args.map(cmdQuote)].join(' ');
      return execFileSync(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', `"${cmdLine}"`], {
        cwd: ROOT_DIR,
        encoding: 'utf8',
        windowsVerbatimArguments: true,
        stdio: ['ignore', 'pipe', 'pipe']
      });
    }
    return execFileSync(target, args, {
      cwd: ROOT_DIR,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    });
  }

  return execFileSync(command, args, {
    cwd: ROOT_DIR,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  });
}

async function fetchFirestoreCollection(projectId, databaseId, apiKey, collectionName) {
  const docs = [];
  let pageToken = '';
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(databaseId)}/documents/${encodeURIComponent(collectionName)}`;

  for (let page = 0; page < 50; page += 1) {
    const url = new URL(baseUrl);
    url.searchParams.set('pageSize', '300');
    if (apiKey) {
      url.searchParams.set('key', apiKey);
    }
    if (pageToken) {
      url.searchParams.set('pageToken', pageToken);
    }

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' }
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`Firestore REST GET ${collectionName} failed (${response.status}): ${errText.slice(0, 200)}`);
    }

    const json = await response.json();
    if (Array.isArray(json.documents)) {
      docs.push(...json.documents);
    }
    if (!json.nextPageToken) {
      break;
    }
    pageToken = json.nextPageToken;
  }

  return docs;
}

function tryParseJson(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed);
  } catch {
    return null;
  }
}

function uploadToGoogleDrive(backupPath) {
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    let folderId = '';
    if (fs.existsSync(DRIVE_FOLDER_ID_FILE)) {
      const cached = fs.readFileSync(DRIVE_FOLDER_ID_FILE, 'utf8').trim();
      if (/^[a-zA-Z0-9_-]{15,}$/.test(cached)) {
        folderId = cached;
      }
    }

    if (!folderId) {
      const searchRaw = runCli('gdrive', [
        'readonly',
        'search',
        '--name-exact',
        DRIVE_FOLDER_NAME,
        '--json'
      ]);
      const searchJson = tryParseJson(searchRaw);
      const items = Array.isArray(searchJson)
        ? searchJson
        : Array.isArray(searchJson?.files)
        ? searchJson.files
        : Array.isArray(searchJson?.items)
        ? searchJson.items
        : [];

      const existingFolder = items.find(
        (f) => f && f.name === DRIVE_FOLDER_NAME && f.mimeType === 'application/vnd.google-apps.folder'
      );

      folderId = existingFolder?.id || '';
      if (!folderId) {
        const mkdirRaw = runCli('gdrive', ['mutate', 'mkdir', DRIVE_FOLDER_NAME, '--json']);
        const mkdirJson = tryParseJson(mkdirRaw);
        folderId = mkdirJson?.id || mkdirJson?.file?.id || '';
        if (!folderId) {
          const idMatch = mkdirRaw.match(/([a-zA-Z0-9_-]{20,})/);
          folderId = idMatch ? idMatch[1] : '';
        }
      }
      if (folderId) {
        fs.writeFileSync(DRIVE_FOLDER_ID_FILE, `${folderId}\n`, 'utf8');
      }
    }

    if (!folderId) {
      throw new Error(`Could not resolve or create Google Drive folder "${DRIVE_FOLDER_NAME}".`);
    }

    const uploadRaw = runCli('gdrive', [
      'mutate',
      'upload',
      backupPath,
      '--parent',
      folderId,
      '--mime-type',
      'application/json',
      '--json'
    ]);
    const uploadJson = tryParseJson(uploadRaw);
    const idMatch = String(uploadRaw || '').match(/\(ID:\s*([a-zA-Z0-9_-]{15,})\)/);
    const fileId = uploadJson?.id || uploadJson?.file?.id || (idMatch ? idMatch[1] : null);
    const webViewLink =
      uploadJson?.webViewLink ||
      uploadJson?.file?.webViewLink ||
      (fileId ? `https://drive.google.com/file/d/${fileId}/view` : null);

    return {
      ok: Boolean(fileId),
      folderId,
      fileId,
      webViewLink,
      error: fileId ? null : `Unexpected upload response: ${uploadRaw.slice(0, 200)}`
    };
  } catch (err) {
    const stderr = err?.stderr ? String(err.stderr).trim().slice(0, 300) : '';
    return {
      ok: false,
      folderId: null,
      fileId: null,
      webViewLink: null,
      error: stderr || (err instanceof Error ? err.message : String(err)).slice(0, 300)
    };
  }
}

function uploadToGitHubGist(backupPath) {
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    fs.copyFileSync(backupPath, GIST_CANONICAL_FILE);

    let gistId = '';
    if (fs.existsSync(GIST_ID_FILE)) {
      const candidate = fs.readFileSync(GIST_ID_FILE, 'utf8').trim();
      if (/^[a-f0-9]{16,40}$/i.test(candidate)) {
        gistId = candidate;
      }
    }

    if (gistId) {
      runCli('gh', [
        'gist',
        'edit',
        gistId,
        '--add',
        GIST_CANONICAL_FILE
      ]);
      return {
        ok: true,
        action: 'updated',
        gistId,
        url: `https://gist.github.com/${gistId}`,
        error: null
      };
    }

    // Default `gh gist create` creates a secret (private) gist when --public is omitted
    const createOut = runCli('gh', [
      'gist',
      'create',
      GIST_CANONICAL_FILE,
      '--desc',
      'RealLocal Hoan Kiem Daily Database Backup (Off-site)'
    ]).trim();

    const urlMatch = createOut.match(/https:\/\/gist\.github\.com\/(?:[^/\s]+\/)?([a-f0-9]+)/i);
    if (!urlMatch) {
      throw new Error(`Could not extract Gist ID from output: ${createOut.slice(0, 200)}`);
    }
    gistId = urlMatch[1];
    fs.writeFileSync(GIST_ID_FILE, `${gistId}\n`, 'utf8');

    return {
      ok: true,
      action: 'created',
      gistId,
      url: urlMatch[0],
      error: null
    };
  } catch (err) {
    const stderr = err?.stderr ? String(err.stderr).trim().slice(0, 300) : '';
    return {
      ok: false,
      action: null,
      gistId: null,
      url: null,
      error: stderr || (err instanceof Error ? err.message : String(err)).slice(0, 300)
    };
  }
}

async function main() {
  const firebaseConfig = JSON.parse(fs.readFileSync(FIREBASE_CONFIG_PATH, 'utf8'));
  const staticPlaces = JSON.parse(fs.readFileSync(STATIC_PLACES_PATH, 'utf8'));
  const hanoiDate = getHanoiDateString();
  const backedUpAt = new Date().toISOString();
  const gitCommit = getGitCommitShort();

  const firestore = {};
  const firestoreWarnings = [];
  for (const col of FIRESTORE_COLLECTIONS) {
    try {
      firestore[col] = await fetchFirestoreCollection(
        firebaseConfig.projectId,
        firebaseConfig.firestoreDatabaseId,
        firebaseConfig.apiKey,
        col
      );
    } catch (err) {
      firestore[col] = [];
      firestoreWarnings.push(`${col}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  const payload = {
    schemaVersion: '1.0',
    project: 'reallocal-hoan-kiem',
    firebaseProjectId: firebaseConfig.projectId,
    firestoreDatabaseId: firebaseConfig.firestoreDatabaseId,
    backedUpAt,
    hanoiDate,
    gitCommit,
    counts: {
      staticPlaces: Array.isArray(staticPlaces) ? staticPlaces.length : 0,
      firestorePlaces: firestore.places.length,
      firestoreReviews: firestore.reviews.length,
      firestoreContributors: firestore.contributors.length
    },
    staticPlaces,
    firestore
  };

  const payloadCanonical = JSON.stringify(payload);
  const sha256 = crypto.createHash('sha256').update(payloadCanonical).digest('hex');

  const bundle = {
    manifest: {
      schemaVersion: '1.0',
      backedUpAt,
      hanoiDate,
      gitCommit,
      sha256,
      counts: payload.counts,
      firestoreWarnings
    },
    ...payload
  };

  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const localPath = path.join(BACKUP_DIR, `reallocal-backup-${hanoiDate}.json`);
  const serialized = JSON.stringify(bundle, null, 2);
  fs.writeFileSync(localPath, serialized, 'utf8');

  const googleDrive = uploadToGoogleDrive(localPath);
  const githubGist = uploadToGitHubGist(localPath);

  const summary = {
    ok: googleDrive.ok || githubGist.ok,
    hanoiDate,
    backedUpAt,
    gitCommit,
    localPath: path.relative(ROOT_DIR, localPath).replace(/\\/g, '/'),
    sizeBytes: Buffer.byteLength(serialized, 'utf8'),
    sha256,
    counts: payload.counts,
    firestoreWarnings,
    googleDrive,
    githubGist
  };

  console.log(JSON.stringify(summary, null, 2));

  if (!summary.ok) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: err instanceof Error ? err.message : String(err) }));
  process.exitCode = 1;
});
