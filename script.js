/* ==========================================================================
   SCRIPT.JS – Benutzeroberfläche, Events & Seitenlogik
   (Setzt voraus, dass storage.js vorher geladen wurde)
   ========================================================================== */

// ==========================================================================
// 1. DUNKELMODUS (DARK MODE) – Gilt global auf allen Seiten
// ==========================================================================
const themeToggleBtn = document.querySelector("#theme-toggle");
const iconMond = document.querySelector("#theme-icon-mond");
const iconSonne = document.querySelector("#theme-icon-sonne");

function wendeThemeAn(theme) {
  const istDunkel = theme === "dark";
  if (istDunkel) {
    document.documentElement.setAttribute("data-theme", "dark");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  if (iconMond) iconMond.classList.toggle("versteckt", istDunkel);
  if (iconSonne) iconSonne.classList.toggle("versteckt", !istDunkel);
}

wendeThemeAn(localStorage.getItem(STORAGE_KEYS.THEME) || "light");

if (themeToggleBtn) {
  themeToggleBtn.addEventListener("click", () => {
    const istAktuellDark = document.documentElement.getAttribute("data-theme") === "dark";
    const neuesTheme = istAktuellDark ? "light" : "dark";
    localStorage.setItem(STORAGE_KEYS.THEME, neuesTheme);
    wendeThemeAn(neuesTheme);
  });
}

// ==========================================================================
// 2. GEMEINSAME KARTEN-ERZEUGUNG (Bibliothek & Login-Bereich)
// ==========================================================================
function erstelleKartenElement(link, echterIndex, nurLesen = false) {
  const karte = document.createElement("article");
  karte.className = "karte";

  const hatEigenesBild = Boolean(link.bild);
  const bildQuelle = hatEigenesBild ? link.bild : holeWebsiteLogo(link.url);
  const bildKlasse = hatEigenesBild ? "" : "ist-logo";

  let aktionsButtons = "";
  // Geschützte Links erhalten ein zweireihiges Layout mit Kopier-Button für Inkognito-Tabs
  if (nurLesen) {
    aktionsButtons = `
      <div class="karte-aktionen">
        <a href="${link.url}" target="_blank" rel="noopener" class="btn-karte btn-oeffnen">Öffnen</a>
      </div>
    `;
  } else if (link.versteckt) {
    aktionsButtons = `
      <div class="karte-aktionen karte-aktionen-login">
        <div class="aktionen-zeile-oben">
          <button type="button" class="btn-karte btn-oeffnen" data-aktion="kopieren" data-url="${link.url}">Link kopieren</button>
          <a href="${link.url}" target="_blank" rel="noopener noreferrer" class="btn-karte btn-bearbeiten btn-icon" title="Im normalen Tab öffnen">↗</a>
        </div>
        <div class="aktionen-zeile-unten">
          <button type="button" class="btn-karte btn-bearbeiten" data-aktion="bearbeiten" data-index="${echterIndex}">Bearbeiten</button>
          <button type="button" class="btn-karte btn-loeschen" data-aktion="loeschen" data-index="${echterIndex}">Löschen</button>
        </div>
      </div>
    `;
  } else {
    aktionsButtons = `
      <div class="karte-aktionen">
        <a href="${link.url}" target="_blank" rel="noopener" class="btn-karte btn-oeffnen">Öffnen</a>
        <button type="button" class="btn-karte btn-bearbeiten" data-aktion="bearbeiten" data-index="${echterIndex}">Bearbeiten</button>
        <button type="button" class="btn-karte btn-loeschen" data-aktion="loeschen" data-index="${echterIndex}">Löschen</button>
      </div>
    `;
  }

  karte.innerHTML = `
    <img src="${bildQuelle}" class="${bildKlasse}" alt="" onerror="this.src='${STANDARD_BILD}'; this.classList.remove('ist-logo');">
    <div class="karte-inhalt">
      <span class="kategorie-badge">${link.kategorie || "Ohne Kategorie"}</span>
      <h3>${link.titel || link.url}</h3>
      <p>${link.beschreibung || ""}</p>
      ${aktionsButtons}
    </div>
  `;

  return karte;
}

// ==========================================================================
// 3. INITIALISIERUNG NACH DEM LADEN DER LINKS.JSON
// ==========================================================================
async function starteApp() {
  // ------------------------------------------------------------------------
  // A) ÖFFENTLICHE BIBLIOTHEK (bibliothek.html)
  // ------------------------------------------------------------------------
  const bibliothekListe = document.querySelector("#link-liste");

  if (bibliothekListe) {
    const suchFeld = document.querySelector("#such-feld");
    const sucheLeerenBtn = document.querySelector("#suche-leeren");
    const kategorieContainer = document.querySelector("#kategorie-filter");
    const sortierGruppe = document.querySelector(".sortier-gruppe");

    let aktiveKategorie = "Alle";
    let aktiveSortierung = "neueste";

    function aktualisiereKategorieButtons() {
      if (!kategorieContainer) return;

      const oeffentlicheLinks = links.filter((link) => !link.versteckt);
      const kategorienSet = new Set(["Alle"]);
      oeffentlicheLinks.forEach((link) => {
        kategorienSet.add(link.kategorie ? link.kategorie.trim() : "Ohne Kategorie");
      });

      if (!kategorienSet.has(aktiveKategorie)) aktiveKategorie = "Alle";

      kategorieContainer.innerHTML = "";
      kategorienSet.forEach((kategorie) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `filter-btn ${kategorie === aktiveKategorie ? "aktiv" : ""}`;
        btn.textContent = kategorie;
        btn.dataset.kategorie = kategorie;
        kategorieContainer.appendChild(btn);
      });
    }

    function zeigeBibliothek() {
      bibliothekListe.innerHTML = "";
      const suchbegriff = suchFeld ? suchFeld.value.trim().toLowerCase() : "";

      const gefilterteLinks = links.filter((link) => {
        if (link.versteckt) return false;

        const linkKategorie = link.kategorie ? link.kategorie.trim() : "Ohne Kategorie";
        const passtKategorie = aktiveKategorie === "Alle" || linkKategorie === aktiveKategorie;
        const passtSuche =
          !suchbegriff ||
          (link.titel && link.titel.toLowerCase().includes(suchbegriff)) ||
          (link.beschreibung && link.beschreibung.toLowerCase().includes(suchbegriff)) ||
          (link.url && link.url.toLowerCase().includes(suchbegriff)) ||
          linkKategorie.toLowerCase().includes(suchbegriff);

        return passtKategorie && passtSuche;
      });

      if (gefilterteLinks.length === 0) {
        bibliothekListe.innerHTML = `<p class="keine-treffer">Keine passenden Links gefunden.</p>`;
        return;
      }

      const sortierteLinks = sortiereLinks(gefilterteLinks, aktiveSortierung);
      sortierteLinks.forEach((link) => {
        bibliothekListe.appendChild(erstelleKartenElement(link, links.indexOf(link)));
      });
    }

    // Karten-Aktionen (Bearbeiten / Löschen)
    bibliothekListe.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;

      const index = Number(button.dataset.index);
      if (button.dataset.aktion === "loeschen") {
        links.splice(index, 1);
        speichereLinks();
        aktualisiereKategorieButtons();
        zeigeBibliothek();
      } else if (button.dataset.aktion === "bearbeiten") {
        sessionStorage.setItem(STORAGE_KEYS.EDIT_INDEX, index);
        window.location.href = "hinzufuegen.html";
      }
    });

    // Suche & Reset-Button
    if (suchFeld) {
      suchFeld.addEventListener("input", () => {
        if (sucheLeerenBtn) sucheLeerenBtn.classList.toggle("sichtbar", suchFeld.value.length > 0);
        zeigeBibliothek();
      });
    }

    if (sucheLeerenBtn && suchFeld) {
      sucheLeerenBtn.addEventListener("click", () => {
        suchFeld.value = "";
        sucheLeerenBtn.classList.remove("sichtbar");
        suchFeld.focus();
        zeigeBibliothek();
      });
    }

    // Kategorie-Filter
    if (kategorieContainer) {
      kategorieContainer.addEventListener("click", (event) => {
        const btn = event.target.closest(".filter-btn");
        if (!btn) return;
        aktiveKategorie = btn.dataset.kategorie;
        aktualisiereKategorieButtons();
        zeigeBibliothek();
      });
    }

    // Sortier-Icons
    if (sortierGruppe) {
      sortierGruppe.addEventListener("click", (event) => {
        const btn = event.target.closest(".sortier-btn");
        if (!btn) return;

        aktiveSortierung = btn.dataset.sort;
        sortierGruppe.querySelectorAll(".sortier-btn").forEach((b) => {
          b.classList.toggle("aktiv", b === btn);
        });
        zeigeBibliothek();
      });
    }

    aktualisiereKategorieButtons();
    zeigeBibliothek();
  }

  // ------------------------------------------------------------------------
  // B) FORMULAR & LIVE-VORSCHAU (hinzufuegen.html)
  // ------------------------------------------------------------------------
  const linkForm = document.querySelector("#link-form");

  if (linkForm) {
    const urlInput = document.querySelector("#url");
    const titelInput = document.querySelector("#titel");
    const beschreibungInput = document.querySelector("#beschreibung");
    const bildInput = document.querySelector("#bild");
    const kategorieInput = document.querySelector("#kategorie");
    const verstecktInput = document.querySelector("#versteckt");

    const vorschauBild = document.querySelector("#vorschau-bild");
    const vorschauTitel = document.querySelector("#vorschau-titel");
    const vorschauBeschreibung = document.querySelector("#vorschau-beschreibung");
    const vorschauKategorie = document.querySelector("#vorschau-kategorie");

    const gespeicherterIndex = sessionStorage.getItem(STORAGE_KEYS.EDIT_INDEX);
    const bearbeiteIndex = gespeicherterIndex !== null ? Number(gespeicherterIndex) : null;
    const istBearbeitenModus =
      bearbeiteIndex !== null && !Number.isNaN(bearbeiteIndex) && Boolean(links[bearbeiteIndex]);

    let vorschauTimer;

    function aktualisiereVorschau() {
      const formatierteUrl = formatiereUrl(urlInput.value);

      vorschauTitel.textContent = titelInput.value.trim() || urlInput.value.trim() || "Titel der Webseite";
      vorschauBeschreibung.textContent =
        beschreibungInput.value.trim() || "Hier erscheint deine kurze Beschreibung...";
      vorschauKategorie.textContent = kategorieInput.value.trim() || "Ohne Kategorie";

      const eigeneBildUrl = bildInput.value.trim();

      clearTimeout(vorschauTimer);
      if (eigeneBildUrl) {
        vorschauBild.src = eigeneBildUrl;
        vorschauBild.classList.remove("ist-logo");
      } else if (formatierteUrl) {
        // Verzögerung verhindert unnötige API-Anfragen während des Tippens
        vorschauTimer = setTimeout(() => {
          vorschauBild.src = holeWebsiteLogo(formatierteUrl);
          vorschauBild.classList.add("ist-logo");
        }, 350);
      } else {
        vorschauBild.src = STANDARD_BILD;
        vorschauBild.classList.remove("ist-logo");
      }
    }

    vorschauBild.addEventListener("error", () => {
      vorschauBild.src = STANDARD_BILD;
      vorschauBild.classList.remove("ist-logo");
    });

    // Bestehende Daten laden, falls Bearbeiten-Modus aktiv ist
    if (istBearbeitenModus) {
      const aktuellerLink = links[bearbeiteIndex];
      urlInput.value = aktuellerLink.url || "";
      titelInput.value = aktuellerLink.titel || "";
      beschreibungInput.value = aktuellerLink.beschreibung || "";
      bildInput.value = aktuellerLink.bild || "";
      kategorieInput.value = aktuellerLink.kategorie || "";
      if (verstecktInput) verstecktInput.checked = Boolean(aktuellerLink.versteckt);

      const formularTitel = document.querySelector("#formular h2");
      const speicherButton = linkForm.querySelector(".btn-primaer");
      if (formularTitel) formularTitel.textContent = "Link bearbeiten";
      if (speicherButton) speicherButton.textContent = "Änderungen speichern";

      aktualisiereVorschau();
    }

    [urlInput, titelInput, beschreibungInput, bildInput, kategorieInput].forEach((feld) => {
      feld.addEventListener("input", aktualisiereVorschau);
    });

    linkForm.addEventListener("reset", () => {
      sessionStorage.removeItem(STORAGE_KEYS.EDIT_INDEX);
      setTimeout(aktualisiereVorschau, 0);
    });

    linkForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const istVersteckt = verstecktInput ? verstecktInput.checked : false;
      const linkDaten = {
        url: formatiereUrl(urlInput.value),
        titel: titelInput.value.trim(),
        beschreibung: beschreibungInput.value.trim(),
        bild: bildInput.value.trim(),
        kategorie: kategorieInput.value.trim(),
        versteckt: istVersteckt
      };

      if (istBearbeitenModus) {
        links[bearbeiteIndex] = linkDaten;
        sessionStorage.removeItem(STORAGE_KEYS.EDIT_INDEX);
      } else {
        links.push(linkDaten);
      }

      speichereLinks();
      window.location.href = istVersteckt ? "login.html" : "bibliothek.html";
    });
  }

  // ------------------------------------------------------------------------
  // C) STARTSEITEN-DASHBOARD & BACKUP (index.html)
  // ------------------------------------------------------------------------
  const neuesteListe = document.querySelector("#neueste-links-liste");

  if (neuesteListe) {
    const statGesamt = document.querySelector("#stat-gesamt");
    const statKategorien = document.querySelector("#stat-kategorien");
    const statTopKategorie = document.querySelector("#stat-top-kategorie");

    const oeffentlicheLinks = links.filter((link) => !link.versteckt);

    if (statGesamt) statGesamt.textContent = oeffentlicheLinks.length;

    const kategorieZaehler = {};
    oeffentlicheLinks.forEach((link) => {
      const kat = link.kategorie ? link.kategorie.trim() : "Ohne Kategorie";
      kategorieZaehler[kat] = (kategorieZaehler[kat] || 0) + 1;
    });

    const eindeutigeKategorien = Object.keys(kategorieZaehler);
    if (statKategorien) statKategorien.textContent = eindeutigeKategorien.length;

    if (statTopKategorie) {
      if (eindeutigeKategorien.length === 0) {
        statTopKategorie.textContent = "–";
      } else {
        statTopKategorie.textContent = eindeutigeKategorien.reduce((a, b) =>
          kategorieZaehler[a] >= kategorieZaehler[b] ? a : b
        );
      }
    }

    const letzteDrei = oeffentlicheLinks.slice(-3).reverse();

    if (letzteDrei.length === 0) {
      neuesteListe.innerHTML = `<p class="keine-treffer">Du hast noch keine öffentlichen Links gespeichert.</p>`;
    } else {
      letzteDrei.forEach((link) => {
        const karte = document.createElement("article");
        karte.className = "karte";

        const hatEigenesBild = Boolean(link.bild);
        const bildQuelle = hatEigenesBild ? link.bild : holeWebsiteLogo(link.url);
        const bildKlasse = hatEigenesBild ? "" : "ist-logo";

        karte.innerHTML = `
          <img src="${bildQuelle}" class="${bildKlasse}" alt="" onerror="this.src='${STANDARD_BILD}'; this.classList.remove('ist-logo');">
          <div class="karte-inhalt">
            <span class="kategorie-badge">${link.kategorie || "Ohne Kategorie"}</span>
            <h3>${link.titel || link.url}</h3>
            <p>${link.beschreibung || ""}</p>
            <div class="karte-aktionen">
              <a href="${link.url}" target="_blank" rel="noopener" class="btn-karte btn-oeffnen">Öffnen</a>
            </div>
          </div>
        `;

        neuesteListe.appendChild(karte);
      });
    }
  }

  // Backup Export, Import & Sync mit links.json
  const exportBtn = document.querySelector("#backup-export-btn");
  const importInput = document.querySelector("#backup-import-input");
  const syncJsonBtn = document.querySelector("#backup-sync-json-btn"); // NEU

  if (exportBtn) {
    exportBtn.addEventListener("click", () => {
      if (links.length === 0) {
        alert("Du hast noch keine Links gespeichert, die gesichert werden könnten.");
        return;
      }

      const jsonDaten = JSON.stringify(links, null, 2);
      const blob = new Blob([jsonDaten], { type: "application/json" });
      const downloadUrl = URL.createObjectURL(blob);

      const tempLink = document.createElement("a");
      tempLink.href = downloadUrl;
      tempLink.download = "links.json"; // NEU: Direkt als links.json für GitHub/Projektordner speichern
      document.body.appendChild(tempLink);
      tempLink.click();
      document.body.removeChild(tempLink);
      URL.revokeObjectURL(downloadUrl);
    });
  }

  if (importInput) {
    importInput.addEventListener("change", (event) => {
      const datei = event.target.files[0];
      if (!datei) return;

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const geladeneDaten = JSON.parse(e.target.result);
          if (!Array.isArray(geladeneDaten)) throw new Error("Ungültiges Dateiformat");

          const bestaetigt = confirm(
            `Möchtest du ${geladeneDaten.length} Link(s) aus der Sicherung laden?\n\nHinweis: Deine aktuell im Browser gespeicherten Links werden dadurch ersetzt.`
          );

          if (bestaetigt) {
            links = geladeneDaten;
            speichereLinks();
            alert("Sicherung erfolgreich wiederhergestellt!");
            window.location.reload();
          }
        } catch (fehler) {
          alert("Fehler beim Laden der Datei. Bitte wähle eine gültige Backup-JSON-Datei aus.");
          console.error(fehler);
        } finally {
          importInput.value = "";
        }
      };

      reader.readAsText(datei);
    });
  }

  // ------------------------------------------------------------------------
  // D) GESCHÜTZTER LOGIN-BEREICH (login.html)
  // ------------------------------------------------------------------------
  const loginListe = document.querySelector("#login-link-liste");

  if (loginListe) {
    const loginBereich = document.querySelector("#login-bereich");
    const loginBibliothek = document.querySelector("#login-bibliothek");
    const loginForm = document.querySelector("#login-form");
    const passwortInput = document.querySelector("#login-passwort");
    const loginFehler = document.querySelector("#login-fehler");
    const logoutBtn = document.querySelector("#logout-btn");

    const loginSuchFeld = document.querySelector("#login-such-feld");
    const loginSucheLeeren = document.querySelector("#login-suche-leeren");
    const loginKatContainer = document.querySelector("#login-kategorie-filter");
    let aktiveLoginKategorie = "Alle";

    function aktualisiereLoginKategorien() {
      if (!loginKatContainer) return;

      const geschuetzteLinks = links.filter((link) => link.versteckt);
      const kategorienSet = new Set(["Alle"]);
      geschuetzteLinks.forEach((link) => {
        kategorienSet.add(link.kategorie ? link.kategorie.trim() : "Ohne Kategorie");
      });

      if (!kategorienSet.has(aktiveLoginKategorie)) aktiveLoginKategorie = "Alle";

      loginKatContainer.innerHTML = "";
      kategorienSet.forEach((kategorie) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `filter-btn ${kategorie === aktiveLoginKategorie ? "aktiv" : ""}`;
        btn.textContent = kategorie;
        btn.dataset.kategorie = kategorie;
        loginKatContainer.appendChild(btn);
      });
    }

    function zeigeLoginLinks() {
      loginListe.innerHTML = "";
      const suchbegriff = loginSuchFeld ? loginSuchFeld.value.trim().toLowerCase() : "";

      const gefiltert = links.filter((link) => {
        if (!link.versteckt) return false;

        const linkKategorie = link.kategorie ? link.kategorie.trim() : "Ohne Kategorie";
        const passtKategorie = aktiveLoginKategorie === "Alle" || linkKategorie === aktiveLoginKategorie;
        const passtSuche =
          !suchbegriff ||
          (link.titel && link.titel.toLowerCase().includes(suchbegriff)) ||
          (link.beschreibung && link.beschreibung.toLowerCase().includes(suchbegriff)) ||
          (link.url && link.url.toLowerCase().includes(suchbegriff)) ||
          linkKategorie.toLowerCase().includes(suchbegriff);

        return passtKategorie && passtSuche;
      });

      if (gefiltert.length === 0) {
        loginListe.innerHTML = `<p class="keine-treffer">Keine gespeicherten Links in diesem Bereich gefunden.</p>`;
        return;
      }

      gefiltert.forEach((link) => {
        loginListe.appendChild(erstelleKartenElement(link, links.indexOf(link)));
      });
    }

    function aktualisiereLoginAnsicht() {
      if (istEingeloggt()) {
        loginBereich.classList.add("versteckt");
        loginBibliothek.classList.remove("versteckt");
        aktualisiereLoginKategorien();
        zeigeLoginLinks();
      } else {
        loginBereich.classList.remove("versteckt");
        loginBibliothek.classList.add("versteckt");
      }
    }

    if (loginForm) {
      loginForm.addEventListener("submit", (event) => {
        event.preventDefault();
        if (passwortInput.value === LOGIN_PASSWORT) {
          setzeLoginStatus(true);
          loginFehler.style.display = "none";
          loginForm.reset();
          aktualisiereLoginAnsicht();
        } else {
          loginFehler.style.display = "block";
          passwortInput.select();
        }
      });
    }

    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        setzeLoginStatus(false);
        aktualisiereLoginAnsicht();
      });
    }

    loginListe.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;

      const aktion = button.dataset.aktion;

      if (aktion === "kopieren") {
        navigator.clipboard.writeText(button.dataset.url).then(() => {
          const originalText = button.textContent;
          button.textContent = "Kopiert ✔";
          button.classList.add("btn-kopiert");
          setTimeout(() => {
            button.textContent = originalText;
            button.classList.remove("btn-kopiert");
          }, 2200);
        });
        return;
      }

      const index = Number(button.dataset.index);
      if (aktion === "loeschen") {
        links.splice(index, 1);
        speichereLinks();
        aktualisiereLoginKategorien();
        zeigeLoginLinks();
      } else if (aktion === "bearbeiten") {
        sessionStorage.setItem(STORAGE_KEYS.EDIT_INDEX, index);
        window.location.href = "hinzufuegen.html";
      }
    });

    if (loginSuchFeld) {
      loginSuchFeld.addEventListener("input", () => {
        if (loginSucheLeeren) loginSucheLeeren.classList.toggle("sichtbar", loginSuchFeld.value.length > 0);
        zeigeLoginLinks();
      });
    }

    if (loginSucheLeeren && loginSuchFeld) {
      loginSucheLeeren.addEventListener("click", () => {
        loginSuchFeld.value = "";
        loginSucheLeeren.classList.remove("sichtbar");
        loginSuchFeld.focus();
        zeigeLoginLinks();
      });
    }

    if (loginKatContainer) {
      loginKatContainer.addEventListener("click", (event) => {
        const btn = event.target.closest(".filter-btn");
        if (!btn) return;
        aktiveLoginKategorie = btn.dataset.kategorie;
        aktualisiereLoginKategorien();
        zeigeLoginLinks();
      });
    }

    aktualisiereLoginAnsicht();
  }
  // ------------------------------------------------------------------------
  // START: E) STATISCHE LINKS AUS LINKS.JSON (static_links.html)
  // ------------------------------------------------------------------------
  const staticListe = document.querySelector("#static-link-liste");

  if (staticListe) {
    const staticSuchFeld = document.querySelector("#static-such-feld");
    const staticSucheLeeren = document.querySelector("#static-suche-leeren");
    const staticKatContainer = document.querySelector("#static-kategorie-filter");
    const staticSortierGruppe = document.querySelector("#static-sortier-gruppe");

    let statischeLinks = await ladeStatischeLinks();
    let aktiveStaticKategorie = "Alle";
    let aktiveStaticSortierung = "neueste";

    function aktualisiereStaticKategorien() {
      if (!staticKatContainer) return;

      const oeffentlicheStaticLinks = statischeLinks.filter((link) => !link.versteckt);
      const kategorienSet = new Set(["Alle"]);
      oeffentlicheStaticLinks.forEach((link) => {
        kategorienSet.add(link.kategorie ? link.kategorie.trim() : "Ohne Kategorie");
      });

      if (!kategorienSet.has(aktiveStaticKategorie)) aktiveStaticKategorie = "Alle";

      staticKatContainer.innerHTML = "";
      kategorienSet.forEach((kategorie) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `filter-btn ${kategorie === aktiveStaticKategorie ? "aktiv" : ""}`;
        btn.textContent = kategorie;
        btn.dataset.kategorie = kategorie;
        staticKatContainer.appendChild(btn);
      });
    }

    function zeigeStatischeLinks() {
      staticListe.innerHTML = "";
      const suchbegriff = staticSuchFeld ? staticSuchFeld.value.trim().toLowerCase() : "";

      const gefilterteLinks = statischeLinks.filter((link) => {
        if (link.versteckt) return false;

        const linkKategorie = link.kategorie ? link.kategorie.trim() : "Ohne Kategorie";
        const passtKategorie = aktiveStaticKategorie === "Alle" || linkKategorie === aktiveStaticKategorie;
        const passtSuche =
          !suchbegriff ||
          (link.titel && link.titel.toLowerCase().includes(suchbegriff)) ||
          (link.beschreibung && link.beschreibung.toLowerCase().includes(suchbegriff)) ||
          (link.url && link.url.toLowerCase().includes(suchbegriff)) ||
          linkKategorie.toLowerCase().includes(suchbegriff);

        return passtKategorie && passtSuche;
      });

      if (gefilterteLinks.length === 0) {
        staticListe.innerHTML = `<p class="keine-treffer">Keine passenden Links gefunden.</p>`;
        return;
      }

      const sortierteLinks = sortiereLinks(gefilterteLinks, aktiveStaticSortierung);
      sortierteLinks.forEach((link) => {
        staticListe.appendChild(erstelleKartenElement(link, -1, true));
      });
    }

    if (staticSuchFeld) {
      staticSuchFeld.addEventListener("input", () => {
        if (staticSucheLeeren) staticSucheLeeren.classList.toggle("sichtbar", staticSuchFeld.value.length > 0);
        zeigeStatischeLinks();
      });
    }

    if (staticSucheLeeren && staticSuchFeld) {
      staticSucheLeeren.addEventListener("click", () => {
        staticSuchFeld.value = "";
        staticSucheLeeren.classList.remove("sichtbar");
        staticSuchFeld.focus();
        zeigeStatischeLinks();
      });
    }

    if (staticKatContainer) {
      staticKatContainer.addEventListener("click", (event) => {
        const btn = event.target.closest(".filter-btn");
        if (!btn) return;
        aktiveStaticKategorie = btn.dataset.kategorie;
        aktualisiereStaticKategorien();
        zeigeStatischeLinks();
      });
    }

    if (staticSortierGruppe) {
      staticSortierGruppe.addEventListener("click", (event) => {
        const btn = event.target.closest(".sortier-btn");
        if (!btn) return;

        aktiveStaticSortierung = btn.dataset.sort;
        staticSortierGruppe.querySelectorAll(".sortier-btn").forEach((b) => {
          b.classList.toggle("aktiv", b === btn);
        });
        zeigeStatischeLinks();
      });
    }

    aktualisiereStaticKategorien();
    zeigeStatischeLinks();
  }
  // ENDE

}

starteApp();