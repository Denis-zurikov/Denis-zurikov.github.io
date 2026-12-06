// Shared project navigation. Add a new project to this list and include index.js and shell.css on its page.
const projects = [
  {
    "url": "/projects/sotiks/",
    "title": "Корпоративная платформа",
    "kind": "Разработка"
  },
  {
    "url": "/projects/hyperapp/",
    "title": "HyperApp",
    "kind": "Разработка"
  },
  {
    "url": "/projects/bi/",
    "title": "BI-аналитика",
    "kind": "Данные"
  },
  {
    "url": "/projects/hr/",
    "title": "Графики и зарплаты",
    "kind": "Разработка"
  },
  {
    "url": "/projects/rag/",
    "title": "AI / RAG",
    "kind": "Данные"
  },
  {
    "url": "/projects/design/",
    "title": "Дизайн и 3D",
    "kind": "Дизайн"
  },
  {
    "url": "/projects/ru-store/",
    "title": "Ru-Store",
    "kind": "Дизайн"
  },
  {
    "url": "/projects/commerce/",
    "title": "E-commerce",
    "kind": "Разработка"
  },
  {
    "url": "/projects/captcha/",
    "title": "Капча будущего",
    "kind": "Эксперименты"
  }
];
const header = "<header class=\"site-masthead\" data-astro-cid-ctg3m53h><a class=\"brand brand-lockup\" href=\"/#home\" aria-label=\"Zurikoff — главная\" data-astro-cid-ctg3m53h><strong data-astro-cid-ctg3m53h>ZURIKOFF</strong><i aria-hidden=\"true\" data-astro-cid-ctg3m53h></i><span class=\"brand-byline\" data-astro-cid-ctg3m53h>DENIS ZURIKOV<br data-astro-cid-ctg3m53h>DESIGNER &amp; DEVELOPER</span></a><button class=\"exp-menu-trigger\" type=\"button\" aria-label=\"Открыть меню\" aria-expanded=\"false\" data-astro-cid-ctg3m53h><span data-astro-cid-ctg3m53h>Меню</span><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" data-astro-cid-ctg3m53h><path d=\"M3 8h18M3 16h18\" data-astro-cid-ctg3m53h></path></svg></button></header> <dialog class=\"exp-menu\" aria-label=\"Меню сайта\" data-astro-cid-ctg3m53h><div class=\"exp-menu-top\" data-astro-cid-ctg3m53h><span data-astro-cid-ctg3m53h>zurikoff<span style=\"color:#b5ff00\" data-astro-cid-ctg3m53h>.</span></span><button type=\"button\" class=\"exp-close\" aria-label=\"Закрыть меню\" data-astro-cid-ctg3m53h>×</button></div><div class=\"exp-menu-links\" data-astro-cid-ctg3m53h><a href=\"/#home\" data-astro-cid-ctg3m53h><small data-astro-cid-ctg3m53h>01 /</small><strong data-astro-cid-ctg3m53h>Главная<em data-astro-cid-ctg3m53h>.</em></strong><span data-astro-cid-ctg3m53h>↗</span></a><a href=\"/#work\" data-astro-cid-ctg3m53h><small data-astro-cid-ctg3m53h>02 /</small><strong data-astro-cid-ctg3m53h>Проекты<em data-astro-cid-ctg3m53h>.</em></strong><span data-astro-cid-ctg3m53h>↗</span></a><a href=\"/#about\" data-astro-cid-ctg3m53h><small data-astro-cid-ctg3m53h>03 /</small><strong data-astro-cid-ctg3m53h>Обо мне<em data-astro-cid-ctg3m53h>.</em></strong><span data-astro-cid-ctg3m53h>↗</span></a><a href=\"/#contact\" data-astro-cid-ctg3m53h><small data-astro-cid-ctg3m53h>04 /</small><strong data-astro-cid-ctg3m53h>Контакты<em data-astro-cid-ctg3m53h>.</em></strong><span data-astro-cid-ctg3m53h>↗</span></a></div><div class=\"exp-menu-bottom\" data-astro-cid-ctg3m53h>DESIGN / DEVELOPMENT / EXPERIMENTS</div></dialog>";
const dock = "<nav class=\"mobile-dock\" aria-label=\"Навигация\"><a href=\"/\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><path d=\"M3 10l9-7 9 7v10H3zM9 20v-7h6v7\"></path></svg><span>Главная</span></a><button type=\"button\" data-project-menu aria-haspopup=\"dialog\" aria-current=\"page\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><rect x=\"3\" y=\"3\" width=\"7\" height=\"7\" rx=\"2\"></rect><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\" rx=\"2\"></rect><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"2\"></rect><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\" rx=\"2\"></rect></svg><span>Проекты</span></button><a href=\"/projects/hyperapp/\" data-astro-prefetch=\"hover\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"><path d=\"M5 12h14m-6-6 6 6-6 6\"></path></svg><span>Далее</span></a></nav>";
const sheetStart = "<dialog class=\"project-sheet\" aria-labelledby=\"sheet-title\"><div class=\"sheet-handle\"></div><div class=\"sheet-head\"><h2 id=\"sheet-title\">Проекты<span>.</span></h2><button type=\"button\" data-sheet-close aria-label=\"Закрыть\">×</button></div><div class=\"sheet-list\">";
const viewer = "<dialog class=\"image-viewer\"><button type=\"button\" aria-label=\"Закрыть\">×</button><img alt=\"\"></dialog>";
document.addEventListener("astro:page-load", () => {
  const path = location.pathname.replace(/index\.html$/, "").replace(/\/?$/, "/");
  const index = projects.findIndex(project => project.url === path);
  if (index < 0) return;
  const main = document.querySelector("main");
  if (!main || document.querySelector("[data-shared-project-shell]")) return;
  const nextIndex = (index + 1) % projects.length;
  const next = projects[nextIndex];
  const previous = projects[(index + projects.length - 1) % projects.length];
  if (!document.querySelector(".site-masthead")) document.body.insertAdjacentHTML("afterbegin", header);
  const nav = document.createElement("div");
  nav.dataset.sharedProjectShell = "";
  nav.innerHTML = dock + sheetStart + projects.map((project, i) => 
    '<a href="' + project.url + '" data-astro-prefetch="hover"' + (i === index ? ' aria-current="page"' : '') + '><small>' + String(i+1).padStart(2,"0") + '</small><div><strong>' + project.title + '</strong><small>' + project.kind + '</small></div><span>' + (i === index ? '●' : '↗') + '</span></a>'
  ).join("") + '</div></dialog>' + viewer;
  const nextDock = nav.querySelector(".mobile-dock a:last-child");
  nextDock.href = next.url;
  const data = document.createElement("div");
  data.hidden = true;
  Object.assign(data.dataset,{swipePrev:previous.url,swipeNext:next.url,prevTitle:previous.title,nextTitle:next.title});
  nav.append(data);
  const nextLink = document.createElement("a");
  nextLink.className = "next shared-next";
  nextLink.href = next.url;
  nextLink.setAttribute("data-astro-prefetch","hover");
  nextLink.innerHTML = '<div><small>Следующий проект / ' + String(nextIndex+1).padStart(2,"0") + '</small><h2>' + next.title + '</h2></div><span>↗</span>';
  main.append(nextLink);
  document.body.append(nav);
});
