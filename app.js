import { mountModel } from "./models.js";
import { lessonDiagram, mountDiagram } from "./diagrams.js";
import { setupSound, play, stopSound, setVolume } from "./sound.js";
const main = document.querySelector("main"),
  nav = document.querySelector("nav"),
  dialog = document.querySelector("dialog");
const paths = {
  home: "M3 10 12 3l9 7 M5 9v11h5v-6h4v6h5V9",
  topics: "m2 8 10-5 10 5-10 5z M3 13l9 5 9-5 M3 17l9 5 9-5",
  favorites: "M6 3h12v18l-6-4-6 4z",
  settings: "M4 6h16 M4 12h16 M4 18h16 M8 3v6 M16 9v6 M10 15v6",
  back: "m15 4-8 8 8 8",
  next: "m9 5 7 7-7 7",
  star: "m12 2 3 6.4 7 .9-5.2 5 1.3 7-6.1-3.4L5.9 21l1.2-6.7L2 9.3l7-1z",
  book: "M2 5q5-2 10 2 5-4 10-2v14q-5-2-10 1-5-3-10-1z M12 7v13",
  spark: "m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z",
};
const icon = (k) =>
  '<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="' +
  paths[k] +
  '"/></svg>';
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (x) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        x
      ],
  );
const caps = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const tg = window.Telegram?.WebApp,
  inside = !!tg && tg.platform !== "unknown";
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem("pochemuchki." + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function write(k, v) {
  try {
    localStorage.setItem("pochemuchki." + k, JSON.stringify(v));
  } catch {
    notice("На этом устройстве сохранение недоступно.");
  }
}
const saved = read("favorites", []),
  favorites = new Set(Array.isArray(saved) ? saved : []);
const storedPrefs = read("settings", {});
const prefs = {
  sound: storedPrefs.sound !== false,
  volume: Number.isFinite(storedPrefs.volume)
    ? Math.max(0, Math.min(100, storedPrefs.volume))
    : 50,
};
let categories = [],
  articles = new Map(),
  sources = {},
  dispose = () => {},
  ready = false,
  route,
  previous,
  chosen = null,
  modalOpen = false;
const titles = {
  home: "Главная",
  topics: "Темы",
  favorites: "Избранное",
  settings: "Настройки",
};
const button = (label, act, cls = "light") =>
  '<button class="' +
  cls +
  '" data-act="' +
  esc(act) +
  '">' +
  label +
  "</button>";
const go = (label, path, cls = "light") => button(label, "go/" + path, cls);
function notice(message) {
  document.querySelector("#dialog-content").innerHTML =
    "<p>" + esc(message) + "</p>";
  if (!dialog.open) dialog.showModal();
}
function showSources(a) {
 const entries = a.sources.flatMap(k => sources[k]?.entries || []);
 const seen=new Set();
 const list=entries.filter(e=>!seen.has(e.url) && seen.add(e.url));
 document.querySelector("#dialog-content").innerHTML="<h2>Научные источники</h2><p>Для взрослых · редакционный черновик</p>"+
 (list.length?"<ol>"+list.map(e=>"<li>"+esc(e.text)+' <a href="'+esc(e.url)+'" target="_blank" rel="noopener noreferrer">Открыть источник ↗</a></li>').join("")+"</ol>":"<p>Библиография этой статьи проходит сверку.</p>");
 dialog.showModal();
}
dialog.addEventListener("click", (event) => {
  const link = event.target.closest("a[href]");
  if (link && inside && tg.isVersionAtLeast("6.1")) {
    event.preventDefault();
    tg.openLink(link.href);
  }
});
function state() {
  return (
    history.state?.pch || {
      path: location.hash.startsWith("#/") ? location.hash.slice(2) : "home",
      depth: 0,
      scroll: 0,
    }
  );
}
function remember() {
  let s = state();
  history.replaceState(
    { ...history.state, pch: { ...s, scroll: main.scrollTop } },
    "",
  );
}
function navigate(path) {
  if (path === route) return;
  remember();
  history.pushState(
    { pch: { path, depth: state().depth + 1, scroll: 0 } },
    "",
    "#/" + path,
  );
  render();
}
function back() {
  if (dialog.open && !modalOpen) {
    dialog.close();
    return;
  }
  if (state().depth) history.back();
  else navigate("home");
}
function openSources() {
  remember();
  history.pushState(
    { pch: { ...state(), depth: state().depth + 1, modal: true } },
    "",
  );
  render();
}
dialog.oncancel = (e) => {
  e.preventDefault();
  if (modalOpen) back();
  else dialog.close();
};
document.querySelector("#dismiss").onclick = () =>
  modalOpen ? back() : dialog.close();
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) {
    if (modalOpen) back();
    else dialog.close();
  }
});
function header(label, right = "") {
  return (
    "<header>" +
    button(icon("back") + '<span class="vhide">Назад</span>', "back", "round") +
    "<span>" +
    esc(label) +
    '</span><div style="min-width:44px">' +
    right +
    "</div></header>"
  );
}
const star = (id) =>
  '<button aria-label="' +
  (favorites.has(id) ? "Удалить из избранного" : "Добавить в избранное") +
  '" aria-pressed="' +
  favorites.has(id) +
  '" class="star ' +
  (favorites.has(id) ? "on" : "") +
  '" data-act="star/' +
  esc(id) +
  '">' +
  icon("star") +
  "</button>";
function rows(list) {
  return list
    .map(
      (a) =>
        '<div class="row"><button class="question" data-act="go/article/' +
        esc(a.id) +
        '"><img loading="lazy" src="' +
        esc(a.image) +
        '" alt=""><span>' +
        esc(a.title) +
        "</span></button>" +
        star(a.id) +
        "</div>",
    )
    .join("");
}
function home(){
 return '<section class="front"><div class="frontTitle">'+icon('book')+'<h1>Почемучки</h1><p>Познавай мир, созданный<br>Всевышним Аллахом</p></div><img class="frontArt" src="assets/hero.webp" alt="Капля воды на зелёном листе увеличивает узор прожилок"></section><section class="frontMenu">'+go('Начать изучение '+icon('next'),'topics','primary lead')+'<div class="bookActions">'+go(icon('favorites')+' Избранное','favorites','utility')+go(icon('settings')+' Настройки','settings','utility')+'</div>'+button('Выход','exit','exit')+'</section>';
}
function catalogPage(){
 return '<div class="topicMast"><button data-act="back" aria-label="Назад">'+icon('back')+'</button><h1>Темы</h1></div><section class="topicSheet">'+categories.map(c=>go('<img src="'+c.image+'" alt=""><span><strong>'+esc(c.title)+'</strong><small>'+c.items.length+' '+plural(c.items.length)+'</small></span>'+icon('next'),'list/'+c.id,'categoryTile')).join('')+'</section>';
}
function scienceModel(m) {
  return m
    ? '<section class="model"><h2>' +
        esc(m.title) +
        '</h2><small>Условная схема · без масштаба</small><canvas width="720" height="320" aria-label="' +
        esc(m.title) +
        '"></canvas><output></output><input type="range" min="0" max="1" step=".01" value="0" aria-label="Состояние модели"><div class="actions"><button class="light">' +
        esc(m.start) +
        '</button><button class="primary">' +
        esc(m.end) +
        "</button></div><p>" +
        esc(m.note) +
        "</p></section>"
    : "";
}
function article(a, cat) {
  let fact = linkText(caps(a.fact));
  return (
    header(
      cat.title,
      star(a.id) + button(
        '<b>i</b><span class="vhide">Научные источники</span>',
        "sources",
        "round info",
      ),
    ) +
    '<h1 class="article-title">' +
    esc(a.title) +
    '</h1><img class="cover" src="' +
    esc(a.image) +
    '" alt="">' + (a.reflection ? '<div class="reflection">' +
    icon("spark") +
    "<p>" +
    esc(a.reflection) +
    '</p></div>' : '') + (a.summary ? '<p class="summary">'+esc(a.summary)+'</p>' : '') + '<section class="reading">' +
    a.body.map((s) => "<p>" + linkText(s) + "</p>").join("") +
    "</section>" +
    (phenomena[a.id] ? button("▷ "+phenomena[a.id][1],"phenomenon","light ear") : "") +
    lessonDiagram(a.id) +
    [a.model, ...(a.extraModels || [])].map(scienceModel).join("") +
    '<aside class="fact"><h2>Интересный факт</h2><p>' +
    fact +
    "</p></aside>" +
    go("Проверь себя " + icon("next"), "quiz/" + a.id, "primary wide") +
    '<div class="actions">' +
    go("К вопросам", "list/" + cat.id) +
    "</div>"
  );
}
function linkText(s){
 return esc(s).replace(/\b([A-Z]+-\d{2})\b(\.)?/g,(original,id,period)=>{
  const target=articles.get(id);if(!target)return original;
  const label=esc(target.title);
  return '<a class="article-link" data-act="go/article/'+id+'" href="#/article/'+id+'">'+label+'</a>'+ (period && !/[?!.]$/.test(label)?".":"");
 });
}
function quiz(a) {
  let q = a.quiz,
    done = chosen !== null;
  return (
    header("Проверь себя") +
    '<h1>Проверка знаний</h1><div class="prompt">' +
    esc(q.prompt) +
    "</div>" +
    q.choices
      .map(
        (s, i) =>
          '<button class="choice ' +
          (done && i === q.correct
            ? "correct"
            : done && i === chosen
              ? "missed"
              : "") +
          '" data-act="answer/' +
          i +
          '" ' +
          (done ? "disabled" : "") +
          ">" +
          esc(caps(s)) +
          "</button>",
      )
      .join("") +
    (done
      ? '<div class="feedback" role="status"><b>' +
        (chosen === q.correct
          ? "Верно!"
          : "Правильный ответ — " + esc(q.choices[q.correct]) + ".") +
        "</b><p>" +
        esc(caps(q.feedback)) +
        "</p></div>" +
        button("Попробовать ещё раз", "repeat")
      : "") +
    '<div class="actions">' +
    button(done ? "К статье" : "Пропустить", "returnArticle", "primary") +
    go("К вопросам", "list/" + a.category) +
    "</div>"
  );
}
function settings() {
  return (
    header("") +
    '<h1>Настройки</h1><div class="panel"><label>Звуки<input id="sound" type="checkbox" ' +
    (prefs.sound ? "checked" : "") +
    '></label><label for="volume">Громкость <output id="vol">' +
    prefs.volume +
    '%</output></label><input id="volume" type="range" min="0" max="100" value="' +
    prefs.volume +
    '"></div><h2>Экран</h2>'+button(fullscreenLabel(),"display","light wide")+'<p class="sub">Почемучки · 0.2.0-beta.2 · Закрытое тестирование</p>'
  );
}
function render() {
  if (!ready) return;
  const s = state();
  route = s.path;
  const [page, id] = route.split("/"),
    a = articles.get(id),
    cat = categories.find((c) => c.id === (a?.category || id));
  if (s.modal && a && page === "article" && previous === route) {
    modalOpen = true;
    if (!dialog.open) showSources(a);
    return;
  }
  if (dialog.open) dialog.close();
  const closing = modalOpen;
  modalOpen = false;
  if (closing && previous === route && !s.modal) return;
  dispose();
  dispose = () => {};
  if (previous !== route) { chosen = null; stopSound("phenomenon"); }
  previous = route;
  let body,
    tab = page;
  switch (page) {
    case "topics": body=catalogPage(); break;
    case "list":
      if (!cat) break;
      tab = "topics";
      body =
        header("Все темы") +
        "<h1>" +
        esc(cat.title) +
        '</h1><p class="count">' +
        cat.items.length +
        " " +
        plural(cat.items.length) +
        "</p>" +
        rows(cat.items);
      break;
    case "article":
      if (a) {
        body = article(a, cat);
        tab = "topics";
      }
      break;
    case "quiz":
      if (a) {
        body = quiz(a);
        tab = "topics";
      }
      break;
    case "favorites": {
      let list = [...favorites].map((k) => articles.get(k)).filter(Boolean);
      body =
        header("") +
        "<h1>Избранное</h1>" +
        (list.length
          ? rows(list)
          : '<p class="empty">Нажмите звёздочку рядом с вопросом, чтобы сохранить его здесь.</p>' +
            go("Открыть темы", "topics", "primary"));
      break;
    }
    case "settings":
      body = settings();
      break;
    case "exit":
      body =
        '<h1>До встречи!</h1><p>Эту вкладку можно закрыть.</p><div class="actions">' +
        go("Вернуться в приложение", "home", "primary") +
        "</div>";
      break;
    default:
      body = home();
      tab = "home";
  }
  main.innerHTML = body || home();
  if(page==="article" && a){
    mountDiagram(main,a.id);
    const cover=main.querySelector(".cover");
    function sizeCover(){
      const density=Math.max(1,window.devicePixelRatio||1);
      cover.style.setProperty("--detail-width",Math.floor(cover.naturalWidth/density)+"px");
    }
    if(cover.complete && cover.naturalWidth)sizeCover();else cover.addEventListener("load",sizeCover,{once:true});
  }
  main.focus({ preventScroll: true });
  nav.hidden = page === "exit";
  nav.style.display = nav.hidden ? "none" : "";
  nav.innerHTML = Object.entries(titles)
    .map(([k, v]) => go(icon(k) + v, k, tab === k ? "active" : ""))
    .join("");
  if (page === "article" && a?.model) {
    const models = [a.model, ...(a.extraModels || [])];
    const clean = [...main.querySelectorAll(".model")].map((el, i) =>
      mountModel(el, models[i]),
    );
    dispose = () => clean.forEach((fn) => fn());
  }
  main.scrollTop = s.scroll || 0;
  if (inside && tg.isVersionAtLeast("6.1"))
    tg.BackButton[s.depth ? "show" : "hide"]();
  if (s.modal && a) {
    modalOpen = true;
    showSources(a);
  }
}
function plural(n) {
  return n % 10 === 1 && n % 100 !== 11
    ? "вопрос"
    : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14)
      ? "вопроса"
      : "вопросов";
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  if(b.matches("a.article-link")){if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();}
  const [cmd, ...parts] = b.dataset.act.split("/"),
    id = parts.join("/");
  switch (cmd) {
    case "go":
      navigate(id);
      break;
    case "back":
      back();
      break;
    case "sources":
      openSources();
      break;
    case "star":
      if (favorites.has(id)) favorites.delete(id);
      else favorites.add(id);
      write("favorites", [...favorites]);
      if (route === "favorites") {
        remember();
        render();
      } else b.outerHTML = star(id);
      break;
    case "answer":
    case "repeat":
      chosen = cmd === "repeat" ? null : Number(id);
      remember();
      render();
      break;
    case "returnArticle":
      if (state().depth) {
        back();
      } else navigate("article/" + route.split("/")[1]);
      break;
    case "phenomenon":
      if(!prefs.sound || !prefs.volume) notice("Чтобы услышать явление, включите звук и увеличьте громкость в настройках."); else play(phenomena[route.split("/")[1]][0],true,b);break;
    case "display":
      toggleDisplay();break;
    case "exit":
      if (inside) tg.close();
      else navigate("exit");
      break;
  }
});
main.addEventListener("input", (e) => {
  if (e.target.id === "volume") {
    prefs.volume = Number(e.target.value);
    document.querySelector("#vol").textContent = prefs.volume + "%";
  } else if (e.target.id === "sound") prefs.sound = e.target.checked;
  else return;
  write("settings", prefs);
  setVolume(prefs);
});
window.addEventListener("popstate", render);
window.addEventListener("pagehide", remember);
if (inside) {
  tg.ready();
  tg.expand();
  if (tg.isVersionAtLeast("6.1")) {
    tg.BackButton.onClick(back);
    tg.setHeaderColor("#faf6ec");
    tg.setBackgroundColor("#faf6ec");
  }
  if (tg.isVersionAtLeast("7.7")) tg.disableVerticalSwipes();
  if (tg.isVersionAtLeast("8.0"))
    tg.onEvent("deactivated", () =>
      window.dispatchEvent(new Event("app-pause")),
    );
}
const phenomena = {
 "WATER-03":["stream","Послушать течение воды"],"WATER-11":["boil","Послушать кипение"],"WATER-12":["boil","Послушать кипение"],
 ...Object.fromEntries([8,9,10,11].map(n=>["AIR-"+String(n).padStart(2,"0"),["wind","Послушать ветер"]])),
 ...Object.fromEntries([18,19,20,21].map(n=>["AIR-"+n,["rain","Послушать дождь"]])),
 "AIR-35":["thunder","Послушать гром"],"AIR-36":["thunder","Послушать гром"]
};
setupSound(prefs);
const nativeFull=inside && tg.isVersionAtLeast("8.0");
function fullscreenLabel(){
 if(nativeFull)return tg.isFullscreen?"Выйти из полного экрана":"На весь экран";
 if(document.fullscreenElement)return "Выйти из полного экрана";
 return "На весь экран";
}
async function toggleDisplay(){
 try{
 if(nativeFull){tg.isFullscreen?tg.exitFullscreen():tg.requestFullscreen();return;}
 if(document.fullscreenElement)await document.exitFullscreen();
 else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
 else {if(inside)tg.expand();notice("Приложение использует всю высоту, доступную в этом окне.");}
 }catch{notice("Полноэкранный режим здесь недоступен.");}
}
function syncDisplay(){const b=main.querySelector('[data-act="display"]');if(b)b.textContent=fullscreenLabel()}
document.addEventListener("fullscreenchange",syncDisplay);
if(nativeFull){tg.onEvent("fullscreenChanged",syncDisplay);tg.onEvent("fullscreenFailed",()=>notice("Telegram оставил приложение в развёрнутом окне."));}
async function load(url) {
  const r = await fetch(url);
  if (!r.ok) throw Error(url);
  return r.json();
}
try {
  [categories, sources] = await Promise.all([
    load("content/catalog.json"),
    load("content/published-sources.json"),
  ]);
  await Promise.all(
    categories.map(async (c) => {
      c.items = await load("content/" + c.file);
      c.items.forEach((a) => articles.set(a.id, a));
    }),
  );
  ready = true;
  if (!history.state?.pch)
    history.replaceState(
      {
        pch: {
          path: location.hash.startsWith("#/")
            ? location.hash.slice(2)
            : "home",
          depth: 0,
          scroll: 0,
        },
      },
      "",
    );
  render();
} catch {
  main.innerHTML =
    '<h1>Не удалось открыть книгу</h1><p>Проверьте подключение и обновите страницу.</p><button class="primary" onclick="location.reload()">Повторить</button>';
}

function updateVisibleHeight(){
 const viewport=window.visualViewport;
 if(viewport && viewport.scale===1)document.documentElement.style.setProperty("--visible-height",Math.floor(viewport.height)+"px");
}
window.visualViewport?.addEventListener("resize",updateVisibleHeight);
updateVisibleHeight();
