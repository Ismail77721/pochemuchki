// Coordinates are a 360 × 160 teaching diagram. t is normalized lesson time.
const aqua = "#90ced0",
  water = "#438f9c",
  ice = "#d7f2f3",
  ink = "#194c48",
  gold = "#dfaf52";
function draw(canvas, kind, t) {
  const g = canvas.getContext("2d");
  g.setTransform(2, 0, 0, 2, 0, 0);
  g.clearRect(0, 0, 360, 160);
  function rect(x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  }
  function ellipse(x, y, a, b, c) {
    g.beginPath();
    g.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
    g.fillStyle = c;
    g.fill();
  }
  function line(x, y, u, v, c = ink, w = 2) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(u, v);
    g.strokeStyle = c;
    g.lineWidth = w;
    g.stroke();
  }
  function arrow(x, y, u, v, c = ink) {
    line(x, y, u, v, c);
    const a = Math.atan2(v - y, u - x);
    for (const d of [-0.55, 0.55])
      line(u, v, u - 8 * Math.cos(a + d), v - 8 * Math.sin(a + d), c);
  }
  function label(x, y, s) {
    g.fillStyle = ink;
    g.font = "bold 14px system-ui";
    g.fillText(s, x, y);
  }
  function tank(x = 45, w = 270, level = 48) {
    rect(x, level, w, 140 - level, aqua);
    line(x, level, x + w, level, water);
    line(x, 16, x, 141);
    line(x + w, 16, x + w, 141);
    line(x, 141, x + w, 141);
  }
  function dot(i) {
    return [63 + ((i * 47) % 228), 58 + ((i * 31) % 72)];
  }
  function bubbles(phase) {
    for (let i = 0; i < 16; i++) {
      let k = (i / 16 + phase) % 1;
      ellipse(62 + i * 15, 134 - 80 * k, 2 + 4 * k, 2 + 4 * k, "#e1f4f1");
    }
  }
  rect(0, 0, 360, 160, "#f7faf2");
  switch (kind) {
    case "iceNetwork": {
      const pts = [];
      for (let i = 0; i < 6; i++) {
        let a = (i * Math.PI) / 3 - 0.2;
        let jx = Math.sin(3 * i + 8 * t) * 14 * (1 - t),
          jy = Math.cos(5 * i + 8 * t) * 13 * (1 - t);
        pts.push([
          180 + (70 + 8 * t) * Math.cos(a) + jx,
          81 + 49 * Math.sin(a) + jy + (i % 2) * 8 * t,
        ]);
      }
      g.setLineDash([3, 4]);
      for (let i = 0; i < 6; i++) {
        const p = pts[i],
          q = pts[(i + 1) % 6];
        if (t > 0.35 || i % 2 === 0) line(...p, ...q, "#668f90", 1.5);
      }
      g.setLineDash([]);
      for (let i = 0; i < 6; i++) {
        const [x, y] = pts[i],
          q = pts[(i + 1) % 6];
        let ang = Math.atan2(q[1] - y, q[0] - x);
        for (let d of [0, 1.82]) {
          let u = x + 13 * Math.cos(ang + d),
            v = y + 13 * Math.sin(ang + d);
          line(x, y, u, v, ink, 2);
          ellipse(u, v, 4, 4, gold);
        }
        ellipse(x, y, 7, 7, water);
      }
      label(16, 25, "O");
      ellipse(41, 20, 6, 6, water);
      label(16, 51, "H");
      ellipse(41, 46, 4, 4, gold);
      break;
    }
    case "iceFloat": {
      tank(45, 270, 75);
      let y = 20 + (75 - 44 * 0.083 - 20) * (1 - (1 - t) ** 3);
      rect(153, y, 44, 44, "#c2e6eb");
      g.strokeStyle = water;
      g.strokeRect(153, y, 44, 44);
      line(46, 75, 314, 75, water);
      break;
    }
    case "capillary": {
      tank(40, 280, 112);
      [13, 35].forEach((w, i) => {
        let x = 115 + i * 86,
          top = 112 - (i ? 36 : 83) * Math.sqrt(t);
        rect(x, top, w, 113 - top, aqua);
        g.beginPath();
        g.moveTo(x, top - 3);
        g.quadraticCurveTo(x + w / 2, top + 4, x + w, top - 3);
        g.strokeStyle = water;
        g.stroke();
        line(x, 16, x, 128);
        line(x + w, 16, x + w, 128);
      });
      break;
    }
    case "hydration": {
      for (let n = 0; n < 2; n++) {
        let x = 86 + 180 * n;
        ellipse(x, 80, 18, 18, n ? gold : aqua);
        label(x - 12, 84, n ? "Cl⁻" : "Na⁺");
        for (let i = 0; i < 5; i++) {
          let a = (i * Math.PI * 2) / 5 + 0.25,
            dist = 59 - 16 * t;
          let u = x + dist * Math.cos(a),
            v = 80 + dist * Math.sin(a);
          g.globalAlpha = 0.2 + 0.8 * t;
          for (let d of [-0.91, 0.91]) {
            let ang = a + (n ? Math.PI : 0) + d;
            let h = u + 11 * Math.cos(ang),
              k = v + 11 * Math.sin(ang);
            line(u, v, h, k);
            ellipse(h, k, 3, 3, gold);
          }
          ellipse(u, v, 5, 5, water);
        }
        g.globalAlpha = 1;
      }
      break;
    }
    case "lightIce": {
      rect(84, 23, 190, 113, ice);
      for (let i = 0; i < 10 * t; i++) {
        let [x, y] = dot(i);
        ellipse(105 + (x % 146), 32 + (y % 95), 5, 5, "white");
      }
      for (let i = 0; i < 3; i++) {
        let y = 50 + 24 * i;
        arrow(18, y, 161, y, gold);
        arrow(161, y, 323, y + 29 * (i - 1) * t, gold);
      }
      break;
    }
    case "pump": {
      line(54, 120, 220, 120, aqua, 14);
      line(220, 120, 220, 28, aqua, 14);
      ellipse(84, 120, 15, 15, water);
      if (t > 0) {
        arrow(112, 120, 184, 120, ink);
        arrow(220, 110, 220, 110 - 76 * t, ink);
      }
      label(35, 88, "Насос");
      break;
    }
    case "drying": {
      for (let i = 0; i < 2; i++) {
        let x = 25 + i * 169;
        rect(x, 66, 139, 60, "#d6c7ae");
        rect(x, 66, 139 * (1 - t * (i ? 0.36 : 0.88)), 60, aqua);
        label(x, 45, i ? "Влажный воздух" : "Сухой воздух");
      }
      break;
    }
    case "saturation": {
      tank();
      for (let i = 0; i < 40; i++) {
        let [x, y] = dot(i);
        ellipse(x, y, 2, 2, water);
      }
      rect(158, 137 - 23 * t, 25 * t, 23 * t, "white");
      label(48, 32, "Температура постоянна");
      break;
    }
    case "detergent": {
      rect(35, 128, 290, 12, "#ccbea8");
      let y = 120 - 50 * t;
      ellipse(180, y, 34 - 10 * t, 8 + 16 * t, gold);
      for (let i = 0; i < 10; i++) {
        let a = (i * Math.PI) / 5,
          x = 180 + (36 - 10 * t) * Math.cos(a),
          v = y + (10 + 16 * t) * Math.sin(a);
        if (v > 127) continue;
        line(x, v, x + 9 * Math.cos(a), v + 9 * Math.sin(a), ink);
        ellipse(x + 10 * Math.cos(a), v + 10 * Math.sin(a), 3, 3, water);
      }
      break;
    }

    case "water1":
      tank();
      for (let i = 0; i < 15 * t; i++) {
        let [x, y] = dot(i);
        ellipse(x, y, 2, 2, "#978469");
      }
      for (let i = 0; i < 3; i++) {
        let y = 68 + i * 22;
        arrow(12, y, 182, y, gold);
        arrow(182, y, 339, y + (i - 1) * 34 * t, gold);
      }
      break;
    case "water2":
      tank();
      for (let i = 0; i < 24 * t; i++) {
        let [x, y] = dot(i);
        ellipse(x, y, 4, 4, i % 2 ? gold : water);
      }
      label(60, 37, "H₂O");
      break;
    case "water3":
      for (let i = 0; i < 2; i++) {
        let y = 43 + 65 * i;
        line(24, y, 330, y + 43, "#b6b5a5", 5);
        line(
          25,
          y - 4,
          26 + (292 * t) / (1 + i * 1.8),
          y - 4 + (40 * t) / (1 + i * 1.8),
          i ? gold : water,
          7,
        );
        label(24, y - 14, i ? "Мёд" : "Вода");
      }
      break;
    case "water4":
    case "water5": {
      let h = 82 * (1 + 0.09 * t);
      tank(80, 160, 140 - h);
      rect(81, 140 - h, 158, h * t, ice);
      for (let i = 0; i < 18; i++) {
        let x = 94 + (i % 6) * 25,
          y = 132 - Math.floor(i / 6) * 27 * (1 + 0.09 * t);
        ellipse(
          x + Math.sin(i * 7) * (1 - t) * 4,
          y + Math.cos(i * 5) * (1 - t) * 4,
          3,
          3,
          water,
        );
      }
      arrow(251, 88, 300, 88, gold);
      label(252, 72, "Тепло");
      label(82, 31, t > 0.99 ? "Лёд" : t > 0.01 ? "Вода и лёд" : "Вода");
      break;
    }
    case "water6":
      rect(16, 90, 328, 45, ice);
      line(35 + 180 * t, 86, 122 + 180 * t, 86, "#657673", 7);
      arrow(62 + 180 * t, 65, 110 + 180 * t, 65);
      label(25, 125, "Лёд");
      break;
    case "water7":
      tank();
      for (let i = 0; i < 3; i++)
        rect(
          46,
          50 + 30 * i,
          268,
          30,
          "rgba(34,112,148," + t * (i + 1) * 0.09 + ")",
        );
      rect(45, 45, 270, 6 * t, ice);
      if (t < 0.48) {
        arrow(172, 65, 172, 107);
        arrow(195, 107, 195, 65);
      }
      label(64, 70, t > 0.6 ? "Подо льдом ≈ 0 °C" : "Поверхность ≈ 4 °C");
      label(64, 128, "У дна ≈ 4 °C");
      break;
    case "water8":
      rect(30, 80, 300, 52, ice);
      rect(45, 78, 265, 24 * t, aqua);
      for (let i = 0; i < 24; i++)
        ellipse(66 + i * 10, 75 + (i % 3) * 8 * t, 2, 2, ink);
      label(45, 62, "Соль и лёд");
      break;
    case "water9":
      tank();
      rect(46, 49, 266 * t, 90, ice);
      for (let i = 0; i < 18; i++) {
        let [x, y] = dot(i);
        if (x < 46 + 266 * t) ellipse(x, y, 2 + (i % 3), 2 + (i % 3), "white");
      }
      label(48, 31, "Граница замерзания →");
      break;
    case "water10":
      rect(46, 24, 260, 12, "#998366");
      g.beginPath();
      g.moveTo(162 - 16 * t, 36);
      g.lineTo(201 + 11 * t, 36);
      g.lineTo(182, 56 + 75 * t);
      g.closePath();
      g.fillStyle = aqua;
      g.fill();
      ellipse(182, 65 + 75 * t, 3, 5, water);
      break;
    case "water11":
    case "water12":
      tank();
      if (t > 0.35) bubbles(t);
      else
        for (let i = 0; i < 10; i++)
          ellipse(49 + i * 28, 135 - (i % 3), 2, 2, "white");
      label(
        55,
        33,
        t > 0.35
          ? "Пузырьки водяного пара"
          : kind === "water12"
            ? "Растворённый воздух"
            : "До кипения",
      );
      break;
    case "water13":
      for (let i = 0; i < 6; i++)
        line(40, 98 + i * 6, 290, 98 + i * 6, "#ab9575", 3);
      for (let i = 0; i < 13; i++) {
        let x = 54 + i * 18;
        ellipse(x, 110 - ((i % 3) + 1) * 24 * t, 3, 3, water);
      }
      arrow(42, 35, 218, 35);
      label(225, 40, "Воздух");
      break;
    case "water14":
    case "water15":
      rect(142, 18, 12, 126, "#b9d1ce");
      for (let i = 0; i < 18; i++) {
        ellipse(156 + (i % 2) * 5, 26 + i * 6, 1 + 3 * t, 1 + 4 * t, water);
      }
      arrow(275, 62, 174, 62);
      label(181, 100, "Влажный воздух");
      break;
    case "water16": {
      let r = 43,
        a = r * (1.5 - 0.5 * t),
        b = r / Math.sqrt(1.5 - 0.5 * t);
      ellipse(180, 78, a, b, water);
      ellipse(180, 78, a - 2, b - 2, "#edf9ef");
      label(155, 82, "Воздух");
      break;
    }
    case "water17":
      tank(70, 220, 111);
      rect(151, 14, 56, 122, "#e7e2cf");
      rect(151, 111 - 84 * Math.sqrt(t), 56, 23 + 84 * Math.sqrt(t), aqua);
      for (let i = 0; i < 8; i++)
        line(153 + i * 7, 18, 156 + i * 7, 131, "#afbdad", 1);
      break;
    case "water18":
      line(30, 121, 330, 121);
      g.save();
      g.beginPath();
      g.rect(0, 0, 360, 121);
      g.clip();
      ellipse(178, 121, 47 + 36 * t, 51 / (1 + 0.77 * t) ** 2, aqua);
      g.restore();
      label(35, 145, "Поверхность");
      break;
    case "water19":
      tank();
      for (let i = 0; i < 24; i++) {
        let [u, v] = dot(i),
          x = 151 + (i % 6) * 10,
          y = 132 - Math.floor(i / 6) * 10;
        ellipse(
          x + (u - x) * t,
          y + (v - y) * t,
          4,
          4,
          (i + Math.floor(i / 6)) % 2 ? gold : water,
        );
      }
      label(62, 32, "Na⁺");
      ellipse(51, 27, 4, 4, water);
      label(138, 32, "Cl⁻");
      ellipse(127, 27, 4, 4, gold);
      break;
    case "water20":
      for (let i = 0; i < 2; i++) {
        let x = 30 + i * 169;
        tank(x, 128);
        let f = 1 - t * (i ? 0.93 : 0.44);
        rect(x + 54, 136 - 32 * f, 32 * f, 32 * f, "white");
        label(x + 8, 32, i ? "Тёплая" : "Холодная");
      }
      break;
    case "water21": {
      tank();
      let spread = Math.sin(Math.PI * t);
      rect(46, 48, 268, 19 * (1 - spread), gold);
      for (let i = 0; i < 32; i++) {
        let [x, y] = dot(i);
        ellipse(x, 54 + (y - 52) * spread, 4 * spread, 4 * spread, gold);
      }
      label(55, 32, t > 0.05 && t < 0.95 ? "Временная эмульсия" : "Слой масла");
      break;
    }
    case "water22":
      for (let i = 0; i < 2; i++) {
        let x = 33 + 165 * i;
        rect(x, 114, 133, 12, "#d4c2a1");
        arrow(x, 66, x + 100, 66, water);
        if (i) ellipse(x + 60, 111, 36, 5, gold);
        else
          for (let j = 0; j < 15; j++)
            ellipse(x + 18 + j * 6 + 32 * t, 109 - 28 * t * (j % 3), 2, 2, ink);
        label(x, 42, i ? "Масло" : "Соль");
      }
      break;
    case "water23":
      line(22, 47, 178, 116, "#968d70", 6);
      rect(177, 113, 150, 29, aqua);
      for (let i = 0; i < 10; i++) {
        let f = (i / 10 + t) % 1;
        ellipse(27 + 219 * f, 49 + 64 * Math.min(1, f * 1.4), 3, 3, gold);
      }
      arrow(278, 102, 278, 53, water);
      label(188, 39, "Испарение воды");
      label(28, 147, "Ионы → в море");
      break;
    case "water24":
      tank(35, 290, 78);
      rect(134, 54 - 6 * t, 80, 45, "#b88b53");
      line(35, 78, 325, 78, water);
      arrow(174, 79, 174, 40);
      arrow(174, 79, 174, 118);
      label(40, 32, "Силы в равновесии");
      break;
    case "water25": {
      tank(42, 140, 44);
      let y = 44 + 90 * t;
      ellipse(111, y, 7, 7, ink);
      for (let [x, v] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        arrow(
          111 + x * (18 + 10 * t),
          y + v * (18 + 10 * t),
          111 + x * 9,
          y + v * 9,
          water,
        );
      label(196, 70, (10 * t).toFixed(1) + " м");
      label(196, 96, "≈ " + Math.round(100 + 98.1 * t) + " кПа");
      break;
    }
    case "water26": {
      let w = 50 + 220 * t;
      rect(24, 55, w, 68, "rgb(" + Math.round(219 - 109 * t) + ",220,229)");
      for (let i = 0; i < 3; i++) {
        const c = ["#d75440", "#489966", "#377cc4"][i];
        g.globalAlpha = 1;
        line(12, 73 + i * 16, 30, 73 + i * 16, c, 3);
        g.globalAlpha = 1 - t * [0.8, 0.35, 0.12][i];
        arrow(30, 73 + i * 16, 46 + w, 73 + i * 16, c);
      }
      g.globalAlpha = 1;
      label(23, 36, "Путь света в воде");
      break;
    }
  }
}
export function mountModel(host, model) {
  if (!model) return () => {};
  const c = host.querySelector("canvas"),
    range = host.querySelector("input"),
    buttons = host.querySelectorAll("button"),
    out = host.querySelector("output");
  let raf = 0;
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }
  function show(v) {
    range.value = v;
    draw(c, model.kind, v);
    out.textContent =
      v <= 0
        ? model.start
        : v >= 1
          ? model.kind === "water21"
            ? "Снова два слоя"
            : model.end
          : "Промежуточное состояние";
  }
  function move(end) {
    stop();
    let start = +range.value;
    if (start === end) {
      start = 1 - end;
      show(start);
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      show(end);
      return;
    }
    let begin = performance.now();
    function frame(now) {
      let f = Math.min(1, (now - begin) / 2400);
      show(start + (end - start) * f);
      if (f < 1) raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
  }
  buttons[0].onclick = () => move(0);
  buttons[1].onclick = () => move(1);
  range.oninput = () => {
    stop();
    show(+range.value);
  };
  show(0);
  function pause() {
    if (document.hidden) stop();
  }
  document.addEventListener("visibilitychange", pause);
  window.addEventListener("app-pause", stop);
  return () => {
    stop();
    document.removeEventListener("visibilitychange", pause);
    window.removeEventListener("app-pause", stop);
  };
}
