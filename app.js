(function () {
  var PAGES = ["home", "about", "materials", "schedule", "news", "contacts"];

  function h(tag, props, kids) {
    var e = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === "text") e.textContent = props[k];
      else if (k === "html") e.innerHTML = props[k];
      else e.setAttribute(k, props[k]);
    });
    (kids || []).forEach(function (c) { e.appendChild(c); });
    return e;
  }
  function $(id) { return document.getElementById(id); }
  function tagList(items) {
    return h("div", { "class": "tags" }, items.map(function (t) { return h("span", { "class": "tag", text: t }); }));
  }

  /* ---------- навигация ---------- */
  function route() {
    var hash = (location.hash || "#home").slice(1);
    if (PAGES.indexOf(hash) < 0) hash = "home";
    PAGES.forEach(function (id) { $(id).classList.toggle("on", id === hash); });
    document.querySelectorAll("nav a").forEach(function (a) {
      if (a.getAttribute("href") === "#" + hash) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    var cur = document.querySelector('nav a[aria-current="page"]');
    document.title = cur.textContent + " — Информационная система кафедры";
    window.scrollTo(0, 0);
  }

  /* ---------- преподаватели, дисциплины, группы ---------- */
  function renderTeachers(list) {
    var root = $("teachers");
    list.forEach(function (t) {
      root.appendChild(h("article", { "class": "tc" }, [
        h("div", { "class": "av", html: t.avatar }),
        h("h3", { text: t.name }),
        h("p", { "class": "pos", text: t.position }),
        tagList(t.disciplines)
      ]));
    });
  }
  function renderAreas(list) {
    var root = $("areas");
    list.forEach(function (a) {
      var tags = tagList(a.items);
      tags.style.marginTop = "8px";
      root.appendChild(h("div", { "class": "card" }, [h("h3", { text: a.name }), tags]));
    });
  }
  function renderGroups(levels, directions) {
    var root = $("groups");
    var head = h("div", { "class": "gr gh" }, [h("div", { text: "Курс" })]);
    directions.forEach(function (d) { head.appendChild(h("div", { text: d })); });
    root.appendChild(head);
    levels.forEach(function (lv) {
      root.appendChild(h("div", { "class": "gl", text: lv.level }));
      lv.rows.forEach(function (r) {
        var row = h("div", { "class": "gr" }, [h("div", { "class": "gc", text: r.course })]);
        r.groups.forEach(function (g, i) {
          row.appendChild(h("div", { "data-l": directions[i] }, [h("span", { "class": "pill", text: g })]));
        });
        root.appendChild(row);
      });
    });
  }

  /* ---------- учебные материалы ---------- */
  function linkList(title, items) {
    var ul = h("ul", { "class": "links" }, items.map(function (i) {
      var a = h("a", { href: i.url, text: i.title });
      if (/^https?:/.test(i.url)) { a.target = "_blank"; a.rel = "noopener"; }
      return h("li", {}, [a]);
    }));
    return h("div", { "class": "card" }, [h("h3", { text: title }), ul]);
  }
  function embed(url, title) {
    if (!url) return h("div", { "class": "frame", role: "img", "aria-label": "Место для " + title });
    return h("iframe", { "class": "frame", src: url, title: title, loading: "lazy", allowfullscreen: "" });
  }
  function renderMaterials(list) {
    var root = $("materials-root");
    list.forEach(function (m) {
      var box = h("div", { "class": "mat" });
      box.appendChild(h("h3", { text: "Дисциплина: " + m.discipline }));
      box.appendChild(h("div", { "class": "grid" }, [
        linkList("Лекции", m.lectures), linkList("Практические работы", m.practices), linkList("Полезные ссылки", m.links)
      ]));
      box.appendChild(h("h3", { style: "margin-top:1.8em", text: "Учебный документ (Google Docs)" }));
      box.appendChild(embed(m.docUrl, "документа Google Docs"));
      box.appendChild(h("h3", { style: "margin-top:1.8em", text: "Презентация (Google Slides)" }));
      box.appendChild(embed(m.slidesUrl, "презентации Google Slides"));
      if (m.youtubeId) {
        box.appendChild(h("h3", { style: "margin-top:1.8em", text: "Учебное видео" }));
        box.appendChild(embed("https://www.youtube.com/embed/" + m.youtubeId, "Учебное видео"));
      }
      root.appendChild(box);
    });
  }

  /* ---------- расписание с фильтрами ---------- */
  function renderSchedule(rows, levels) {
    var cs = $("csel"), gs = $("gsel"), body = document.querySelector("#tt tbody");
    var courses = [];
    levels.forEach(function (lv) {
      lv.rows.forEach(function (r) {
        var c = lv.level === "Магистратура" ? "Магистратура" : r.course;
        if (courses.indexOf(c) < 0) courses.push(c);
        r.groups.forEach(function (g) { gs.appendChild(h("option", { "data-c": c, text: g })); });
      });
    });
    courses.forEach(function (c) { cs.appendChild(h("option", { text: c })); });

    rows.forEach(function (r) {
      var tr = h("tr", { "data-g": r.group, "data-c": r.course });
      [r.day, r.time, r.course, r.group, r.discipline, r.type, r.room, r.teacher].forEach(function (v) {
        tr.appendChild(h("td", { text: v }));
      });
      body.appendChild(tr);
    });

    function filt() {
      var c = cs.value, g = gs.value, n = 0;
      Array.prototype.forEach.call(gs.options, function (o) {
        if (o.value === "all" || !o.hasAttribute("data-c")) return;
        var hide = c !== "all" && o.getAttribute("data-c") !== c;
        o.hidden = hide; o.disabled = hide;
        if (hide && o.selected) { gs.value = "all"; g = "all"; }
      });
      body.querySelectorAll("tr").forEach(function (r) {
        var ok = (c === "all" || r.getAttribute("data-c") === c) && (g === "all" || r.getAttribute("data-g") === g);
        r.style.display = ok ? "" : "none";
        if (ok) n++;
      });
      $("empty").hidden = n > 0;
    }
    cs.addEventListener("change", filt);
    gs.addEventListener("change", filt);
    $("reset").addEventListener("click", function () { cs.value = "all"; gs.value = "all"; filt(); });
  }

  /* ---------- новости ---------- */
  function renderNews(list) {
    var root = $("news-list");
    list.forEach(function (n) {
      root.appendChild(h("article", { "class": "news" }, [
        h("div", { "class": "news-icon", html: n.icon }),
        h("div", {}, [
          h("time", { "class": "note", datetime: n.date, text: n.dateText }),
          h("h3", { text: n.title }),
          h("p", { text: n.text })
        ])
      ]));
    });
  }

  /* ---------- запуск ---------- */
  window.addEventListener("hashchange", route);
  route();
  fetch("data.json")
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) {
      renderTeachers(d.teachers);
      renderAreas(d.disciplineAreas);
      renderGroups(d.groups, d.directions);
      renderMaterials(d.materials);
      renderSchedule(d.schedule, d.groups);
      renderNews(d.news);
    })
    .catch(function () { $("err").hidden = false; });
})();
