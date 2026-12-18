/* =========================================================
   CONFIGURACIÓN  ✏️  (edita solo esta parte)
   ========================================================= */

// Fecha y hora del evento (zona horaria de Ecuador, -05:00)
const FECHA_EVENTO = "2027-01-23T16:00:00-05:00";

// UBICACIÓN — usa UNA de las dos opciones:
// 1) Pega aquí el link de Google Maps (ej: "https://maps.app.goo.gl/xxxxxx")
const UBICACION_URL = "https://maps.app.goo.gl/gywTB4Vq7GNjLhXv9?g_st=iw";
// 2) O escribe las coordenadas (ej: "-0.180653, -78.467834")
const COORDENADAS = "";

/* ========================================================= */

(function () {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const audio = $("#musica");
  const portada = $("#portada");
  const invitacion = $("#invitacion");
  const sobre = $("#sobre");
  const reproductor = $(".reproductor");
  const btnPlay = $("#btnPlay");
  const flotante = $("#musicaFlotante");

  /* ---------- Abrir el sobre ---------- */
  let abierto = false;
  function abrir() {
    if (abierto) return;
    abierto = true;
    if (navigator.vibrate) navigator.vibrate(30);

    // La música inicia con el toque (los móviles solo permiten audio tras una interacción)
    reproducir();

    portada.classList.add("abriendo");
    setTimeout(() => {
      document.body.classList.remove("bloqueado");
      window.scrollTo(0, 0);
      invitacion.classList.add("visible");
      invitacion.removeAttribute("aria-hidden");
      portada.classList.add("oculta");
      flotante.classList.add("visible");
      revisarRevelado();
    }, 1150);
    setTimeout(() => portada.remove(), 2800);
  }
  sobre.addEventListener("click", abrir);

  /* ---------- Revelado al hacer scroll ---------- */
  const elementos = document.querySelectorAll(".revelar");
  let observer = null;
  if ("IntersectionObserver" in window) {
    observer = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("en-vista");
          observer.unobserve(e.target);
        }
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
  }
  function revisarRevelado() {
    if (observer) elementos.forEach((el) => observer.observe(el));
    else elementos.forEach((el) => el.classList.add("en-vista"));
  }

  /* ---------- Onda del reproductor ---------- */
  const onda = $("#onda");
  const alturas = [12, 30, 45, 22, 60, 38, 70, 50, 28, 62, 44, 80, 100, 66, 90, 48, 72, 36, 58, 30, 64, 42, 24, 50, 34, 18, 40, 14, 26, 10];
  alturas.forEach((h, i) => {
    const b = document.createElement("i");
    b.style.setProperty("--h", h);
    b.style.setProperty("--d", (0.45 + ((i * 37) % 50) / 100).toFixed(2) + "s");
    b.style.animationDelay = (-(i % 7) * 0.13).toFixed(2) + "s";
    onda.appendChild(b);
  });

  /* ---------- Música ---------- */
  function reproducir() {
    const p = audio.play();
    if (p && p.catch) p.catch(() => actualizarEstado());
  }
  function alternar() {
    if (audio.paused) reproducir();
    else audio.pause();
  }
  function actualizarEstado() {
    const sonando = !audio.paused;
    reproductor.classList.toggle("sonando", sonando);
    flotante.classList.toggle("sonando", sonando);
    btnPlay.setAttribute("aria-label", sonando ? "Pausar" : "Reproducir");
  }
  audio.addEventListener("play", actualizarEstado);
  audio.addEventListener("pause", actualizarEstado);
  audio.addEventListener("error", actualizarEstado);
  btnPlay.addEventListener("click", alternar);
  flotante.addEventListener("click", alternar);

  $("#btnAtras").addEventListener("click", () => {
    if (isFinite(audio.duration)) audio.currentTime = Math.max(0, audio.currentTime - 10);
  });
  $("#btnAdelante").addEventListener("click", () => {
    if (isFinite(audio.duration)) audio.currentTime = Math.min(audio.duration - 0.1, audio.currentTime + 10);
  });

  // Barra de progreso
  const barra = $("#barra");
  const relleno = $("#barraRelleno");
  const punto = $("#barraPunto");
  const tActual = $("#tActual");
  const tTotal = $("#tTotal");
  const fmt = (s) => {
    if (!isFinite(s)) return "0:00";
    const m = Math.floor(s / 60);
    const r = Math.floor(s % 60);
    return m + ":" + String(r).padStart(2, "0");
  };
  function pintarProgreso() {
    const pct = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
    relleno.style.width = pct + "%";
    punto.style.left = pct + "%";
    tActual.textContent = fmt(audio.currentTime);
  }
  audio.addEventListener("timeupdate", pintarProgreso);
  audio.addEventListener("loadedmetadata", () => { tTotal.textContent = fmt(audio.duration); pintarProgreso(); });

  let arrastrando = false;
  function buscar(clientX) {
    if (!isFinite(audio.duration)) return;
    const r = barra.getBoundingClientRect();
    const pct = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    audio.currentTime = pct * audio.duration;
    pintarProgreso();
  }
  barra.addEventListener("pointerdown", (e) => { arrastrando = true; barra.setPointerCapture(e.pointerId); buscar(e.clientX); });
  barra.addEventListener("pointermove", (e) => { if (arrastrando) buscar(e.clientX); });
  barra.addEventListener("pointerup", () => { arrastrando = false; });
  barra.addEventListener("pointercancel", () => { arrastrando = false; });

  // Pausar si el usuario cambia de app / pestaña, y reanudar al volver
  let pausadaPorOcultar = false;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && !audio.paused) { audio.pause(); pausadaPorOcultar = true; }
    else if (!document.hidden && pausadaPorOcultar) { pausadaPorOcultar = false; reproducir(); }
  });

  /* ---------- Cuenta regresiva ---------- */
  const objetivo = new Date(FECHA_EVENTO).getTime();
  const cd = { d: $("#cdDias"), h: $("#cdHoras"), m: $("#cdMin"), s: $("#cdSeg") };
  const dos = (n) => String(n).padStart(2, "0");
  function poner(el, valor) {
    if (el.textContent !== valor) {
      el.textContent = valor;
      el.classList.remove("tick");
      void el.offsetWidth;
      el.classList.add("tick");
    }
  }
  function contar() {
    let resta = Math.max(0, objetivo - Date.now());
    const d = Math.floor(resta / 864e5); resta -= d * 864e5;
    const h = Math.floor(resta / 36e5); resta -= h * 36e5;
    const m = Math.floor(resta / 6e4); resta -= m * 6e4;
    const s = Math.floor(resta / 1e3);
    poner(cd.d, dos(d)); poner(cd.h, dos(h)); poner(cd.m, dos(m)); poner(cd.s, dos(s));
  }
  contar();
  setInterval(contar, 1000);

  /* ---------- Link de ubicación ---------- */
  const link = $("#linkUbicacion");
  let url = UBICACION_URL.trim();
  if (!url && COORDENADAS.trim()) {
    url = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(COORDENADAS.replace(/\s+/g, ""));
  }
  if (url) link.href = url;
  else link.addEventListener("click", (e) => e.preventDefault());
})();
