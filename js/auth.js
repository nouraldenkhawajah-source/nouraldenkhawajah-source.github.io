/**
 * RACER Game Driver Account Authentication
 * Uses native Web Crypto API (SHA-256 + per-user random salt) — never stores plaintext passwords.
 * Supports Sign Up, Log In, Persistent/Session login, Driver Stats, GDPR JSON Export & Account Deletion.
 */

const USERS_KEY = 'nk_life1_users_v1';
const SESSION_KEY = 'nk_life1_session_v1';

async function sha256Hex(text) {
  if (window.crypto && window.crypto.subtle) {
    const data = new TextEncoder().encode(text);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(hashBuffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Safe fallback if subtle crypto is unavailable on non-secure origin
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fb-${(h >>> 0).toString(16)}`;
}

function randomSalt() {
  const arr = new Uint8Array(12);
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return [...arr].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function loadUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getCurrentUser() {
  try {
    const email = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    if (!email) return null;
    return loadUsers().find((u) => u.email === email) || null;
  } catch {
    return null;
  }
}

export async function signUpUser({ fullName, handle, email, password, remember = true }) {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = fullName.trim();
  const cleanHandle = handle.trim().replace(/^@+/, '').replace(/[^a-zA-Z0-9_-]/g, '');

  if (cleanName.length < 2) throw new Error('Please enter your display name (at least 2 characters).');
  if (cleanHandle.length < 3) throw new Error('Driver handle must be at least 3 letters/numbers.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new Error('Please enter a valid email address.');
  if (password.length < 8) throw new Error('Password must be at least 8 characters long.');

  const users = loadUsers();
  if (users.some((u) => u.email === cleanEmail)) {
    throw new Error('An account with this email already exists. Try logging in instead.');
  }
  if (users.some((u) => u.handle.toLowerCase() === cleanHandle.toLowerCase())) {
    throw new Error('That driver handle is already taken. Choose another one.');
  }

  const salt = randomSalt();
  const passwordHash = await sha256Hex(`${salt}:${password}`);

  const newUser = {
    id: `DRV-${Date.now().toString(36).toUpperCase()}`,
    fullName: cleanName,
    handle: cleanHandle,
    email: cleanEmail,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
    stats: {
      racesCompleted: 0,
      wins: 0,
      bestLapMs: null,
      bestCar: null,
    },
  };

  users.push(newUser);
  saveUsers(users);
  setSession(cleanEmail, remember);
  return newUser;
}

export async function loginUser({ identifier, password, remember = true }) {
  const cleanId = identifier.trim().toLowerCase().replace(/^@+/, '');
  if (!cleanId || !password) throw new Error('Enter your email/handle and password.');

  const users = loadUsers();
  const user = users.find((u) => u.email === cleanId || u.handle.toLowerCase() === cleanId);
  if (!user) throw new Error('No account found matching that email or handle.');

  const hash = await sha256Hex(`${user.salt}:${password}`);
  if (hash !== user.passwordHash) throw new Error('Incorrect password. Please try again.');

  setSession(user.email, remember);
  return user;
}

function setSession(email, remember) {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  if (remember) {
    localStorage.setItem(SESSION_KEY, email);
  } else {
    sessionStorage.setItem(SESSION_KEY, email);
  }
}

export function logoutUser() {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
}

export function recordRaceResult({ won, bestLapMs, carName }) {
  const user = getCurrentUser();
  if (!user) return null;
  const users = loadUsers();
  const idx = users.findIndex((u) => u.email === user.email);
  if (idx === -1) return null;

  const stats = users[idx].stats || { racesCompleted: 0, wins: 0, bestLapMs: null, bestCar: null };
  stats.racesCompleted += 1;
  if (won) stats.wins += 1;
  if (bestLapMs && (!stats.bestLapMs || bestLapMs < stats.bestLapMs)) {
    stats.bestLapMs = bestLapMs;
    stats.bestCar = carName;
  }
  users[idx].stats = stats;
  saveUsers(users);
  return users[idx];
}

export function exportUserDataJson() {
  const user = getCurrentUser();
  if (!user) return null;
  const safeCopy = {
    id: user.id,
    fullName: user.fullName,
    handle: user.handle,
    email: user.email,
    createdAt: user.createdAt,
    stats: user.stats,
    exportedAt: new Date().toISOString(),
  };
  const blob = new Blob([JSON.stringify(safeCopy, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `RACER-Account-${user.handle}.json`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 1000);
  return true;
}

export function deleteCurrentUserAccount() {
  const user = getCurrentUser();
  if (!user) return false;
  const remaining = loadUsers().filter((u) => u.email !== user.email);
  saveUsers(remaining);
  logoutUser();
  return true;
}

export function formatLapMs(ms) {
  if (!ms || !Number.isFinite(ms)) return '--:--.---';
  const mins = Math.floor(ms / 60000);
  const secs = Math.floor((ms % 60000) / 1000);
  const millis = Math.floor(ms % 1000);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
}
