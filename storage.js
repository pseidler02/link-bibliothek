/* ==========================================================================
   STORAGE.JS – Datenhaltung, Login-Status & allgemeine Hilfsfunktionen
   ========================================================================== */

const STORAGE_KEYS = {
  LINKS: "links",
  THEME: "theme",
  LOGIN: "istEingeloggt",
  EDIT_INDEX: "bearbeiteIndex"
};

const LOGIN_PASSWORT = "1248";
const STANDARD_BILD = "https://placehold.co/600x400?text=Kein+Bild";

// --- Links laden & speichern ---
let links = JSON.parse(localStorage.getItem(STORAGE_KEYS.LINKS)) || [];

function speichereLinks() {
  localStorage.setItem(STORAGE_KEYS.LINKS, JSON.stringify(links));
}

// --- Login-Status (Session) ---
function istEingeloggt() {
  return sessionStorage.getItem(STORAGE_KEYS.LOGIN) === "true";
}

function setzeLoginStatus(status) {
  if (status) {
    sessionStorage.setItem(STORAGE_KEYS.LOGIN, "true");
  } else {
    sessionStorage.removeItem(STORAGE_KEYS.LOGIN);
  }
}

// --- URL-Formatierung & Logo-Abruf ---
function formatiereUrl(url) {
  const bereinigt = url.trim();
  if (!bereinigt) return "";
  if (!bereinigt.startsWith("http://") && !bereinigt.startsWith("https://")) {
    return "https://" + bereinigt;
  }
  return bereinigt;
}

function holeWebsiteLogo(url) {
  if (!url) return STANDARD_BILD;
  try {
    const urlObjekt = new URL(formatiereUrl(url));
    const domain = urlObjekt.hostname;
    const fallbackIcon = encodeURIComponent(`https://icons.duckduckgo.com/ip3/${domain}.ico`);
    return `https://unavatar.io/${domain}?fallback=${fallbackIcon}`;
  } catch {
    return STANDARD_BILD;
  }
}

// --- Sortierung ---
function sortiereLinks(linkArray, modus) {
  const kopie = [...linkArray];

  if (modus === "az") {
    return kopie.sort((a, b) => {
      const nameA = (a.titel || a.url || "").toLowerCase();
      const nameB = (b.titel || b.url || "").toLowerCase();
      return nameA.localeCompare(nameB, "de");
    });
  }

  // Standard: "neueste" zuerst
  return kopie.reverse();
}