"use strict";

const goals = {
  fitness: "Fitter werden",
  style: "Mein Auftreten verbessern",
  social: "Sicherer im Gespräch werden",
  focus: "Weniger am Handy sein",
  morning: "Früher in den Tag starten",
  food: "Bewusster essen",
};
const options = (...labels) => labels.map((label, index) => [String(index), label]);
const question = (id, title, choices, extra = {}) => ({ id, title, choices, ...extra });
const info = (id, title, description, items) => ({ id, title, description, items });
const modules = {
  fitness: [
    question("frequency", "Wie oft bewegst du dich gerade?", options("Selten oder nie", "1–2 Mal pro Woche", "3–4 Mal pro Woche", "5 Mal oder öfter")),
    question("fitnessAim", "Was willst du beim Training erreichen?", options("Kraft aufbauen", "Ausdauer verbessern", "Beides", "Mehr Bewegung im Alltag")),
    question("venue", "Wo trainierst du am liebsten?", options("Im Fitnessstudio", "Zu Hause", "An beiden Orten")),
  ],
  style: [
    question("look", "Womit willst du bei deinem Auftreten anfangen?", options("Hautpflege", "Haare", "Kleidung", "Haltung"), { multiple: true }),
    info("styleTip", "Halte eine Veränderung fest.", "Wähle eine Sache, die du ausprobieren willst. Eine kurze Notiz reicht, um später zu vergleichen.", ["Kleidung vorbereiten", "Pflege vereinfachen", "Haltung bewusst wahrnehmen"]),
  ],
  social: [
    question("socialSituation", "Welche Gesprächssituation fällt dir schwer?", options("Ein Gespräch eröffnen", "In einer Gruppe mitreden", "Vor anderen sprechen", "Neue Leute kennenlernen")),
    info("socialTip", "Probiere den ersten Satz aus.", "Sprich ihn einmal laut aus. Im Tagesplan findest du eine Übung für deine ausgewählte Situation.", ["Satz vorbereiten", "Laut ausprobieren"]),
  ],
  focus: [
    question("phoneHours", "Wie lange nutzt du täglich dein Handy?", options("Unter 2 Stunden", "2–4 Stunden", "4–6 Stunden", "6 Stunden oder mehr")),
    question("distraction", "Was lenkt dich am häufigsten ab?", options("Kurzvideos", "Soziale Medien", "Spiele", "Chats", "Mehreres davon")),
    info("focusTip", "Mach Ablenkung weniger bequem.", "Plane ein kurzes Zeitfenster und lege dein Handy außer Reichweite. Dein Tagesplan erinnert dich beim Öffnen an den nächsten Schritt.", ["Zeitfenster wählen", "Handy weglegen"]),
  ],
  morning: [
    question("alarm", "Was passiert, wenn der Wecker klingelt?", options("Ich stehe direkt auf", "Ich drücke ein- bis zweimal Snooze", "Ich snooze, bis es spät ist", "Ich verschlafe den Wecker")),
    question("wake", "Wann möchtest du aufstehen?", options("Vor 6 Uhr", "Zwischen 6 und 7 Uhr", "Zwischen 7 und 8 Uhr", "Nach 8 Uhr")),
    info("morningTip", "Bereite den Morgen heute vor.", "Lege etwas bereit, das dir nach dem Aufstehen den Einstieg erleichtert.", ["Wecker stellen", "Erste Handlung festlegen"]),
  ],
  food: [
    question("meal", "Was würde dir beim Essen am meisten helfen?", options("Mahlzeiten vorausplanen", "Regelmäßiger essen", "Bewusster einkaufen")),
  ],
};
const barriers = options("Ich verliere schnell die Motivation", "Ich weiß oft nicht, wo ich anfangen soll", "Mir fehlt Unterstützung", "Ich habe wenig Zeit");
const timeChoices = [["5", "5 Minuten"], ["10", "10 Minuten"], ["20", "20 Minuten"], ["30", "30 Minuten"]];
const storageKey = "takt-v1";
const emptyState = () => ({ step: "welcome", answers: {}, checks: {} });

function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && typeof saved.step === "string" && saved.answers && saved.checks) return saved;
  } catch {
    // A blocked storage API still allows use in this tab.
  }
  return emptyState();
}

let state = restore();
const screen = document.querySelector("#screen");
const navigation = document.querySelector("#navigation");
const actions = document.querySelector("#actions");
const announcement = document.querySelector("#announcement");

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    announcement.textContent = "Dein Browser erlaubt derzeit kein lokales Speichern.";
  }
}

function steps() {
  const selected = (state.answers.goals || []).filter(goal => Object.hasOwn(goals, goal));
  const ordered = [state.answers.priority, ...selected].filter((goal, i, all) => selected.includes(goal) && all.indexOf(goal) === i);
  return [
    { id: "welcome", title: "Dein erster Schritt beginnt hier." },
    question("goals", "Was möchtest du verändern?", Object.entries(goals), { multiple: true, description: "Wähle alle Ziele, die dich gerade beschäftigen." }),
    question("priority", "Was hat für dich Vorrang?", selected.map(goal => [goal, goals[goal]]), { description: "Mit diesem Ziel beginnt dein Tagesplan." }),
    info("overview", "Ein Plan für deine Ziele.", "Dein Schwerpunkt kommt zuerst. Für deine weiteren Ziele sind kleine Schritte eingeplant.", ordered.map(goal => goals[goal])),
    ...ordered.flatMap(goal => modules[goal]),
    question("barrier", "Was hat dich bisher gebremst?", barriers),
    question("budget", "Wie viel Zeit passt in deinen Tag?", timeChoices, { description: "So lange dauern deine Aufgaben zusammen." }),
    question("pace", "Wie möchtest du einsteigen?", options("Heute loslegen", "Erst klein anfangen", "Erst einmal ausprobieren")),
    { id: "name", title: "Wie dürfen wir dich nennen?", description: "Ein Vorname reicht. Du kannst diesen Schritt überspringen." },
    { id: "preview", title: "Dein erster Tag steht." },
    { id: "promise", title: "Womit fängst du an?" },
    { id: "access", title: "Dein Plan ist bereit.", description: "Dein Tagesplan und deine Fortschritte werden in diesem Browser gespeichert." },
    { id: "today", title: "Dein Tag." },
  ];
}

function make(tag, value = "", className = "") {
  const node = document.createElement(tag);
  node.className = className;
  if (value) node.textContent = value;
  return node;
}

function action(parent, label, run, className = "primary") {
  const button = make("button", label, className);
  button.type = "button";
  button.addEventListener("click", run);
  parent.append(button);
  return button;
}

function go(id) {
  state.step = id;
  save();
  render(true);
  window.scrollTo(0, 0);
}

function dateKey(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join("-");
}

function buildPlan() {
  const answer = state.answers;
  const budget = Number(answer.budget) || 5;
  const selected = (answer.goals || []).filter(goal => Object.hasOwn(goals, goal));
  const priority = selected.includes(answer.priority) ? answer.priority : selected[0] || "focus";
  const titles = {
    fitness: (() => {
      const venue = ["im Studio", "zu Hause", "an deinem Trainingsort"][answer.venue] || "an deinem Trainingsort";
      if (answer.frequency === "0") return "Starte mit lockerer Bewegung " + venue + ".";
      return [
        "Wärme dich auf und wiederhole eine vertraute Kraftübung ",
        "Bewege dich in lockerem Tempo ",
        "Wähle eine Kraftübung und plane deine nächste Ausdauereinheit ",
        "Plane eine kurze Bewegungspause ",
      ][answer.fitnessAim ?? 3] + venue + ".";
    })(),
    style: (answer.look || []).map(value => [
      "Lege deine Pflegeprodukte für morgen bereit.",
      "Plane eine einfache Routine für deine Haare.",
      "Lege ein Outfit für morgen zusammen.",
      "Beobachte kurz, wie du am Schreibtisch sitzt, und ändere deine Position.",
    ][value]).filter(Boolean)[0] || "Lege ein Outfit für morgen zusammen.",
    social: [
      "Sprich zwei offene Einstiegsfragen laut aus.",
      "Übe einen Satz, mit dem du dich in ein Gruppengespräch einbringst.",
      "Übe den ersten Satz eines kurzen Vortrags.",
      "Übe, wie du dich einer neuen Person vorstellst.",
    ][answer.socialSituation ?? 0],
    focus: [
      "Lege das Handy außer Reichweite und plane eine Pause von Kurzvideos.",
      "Lege das Handy außer Reichweite und plane eine Pause von sozialen Medien.",
      "Lege das Handy außer Reichweite und plane eine Pause von Spielen.",
      "Lege das Handy außer Reichweite und entscheide, wann du Chats liest.",
      "Lege das Handy außer Reichweite und wähle eine Aufgabe für die freie Zeit.",
    ][answer.distraction ?? 4],
    morning: "Stell deinen Wecker für " + (["vor 6 Uhr", "6–7 Uhr", "7–8 Uhr", "nach 8 Uhr"][answer.wake] || "deine gewünschte Zeit") + (answer.alarm === "0" ? " und lege deine erste Aufgabe bereit." : " und lege ihn außer Reichweite."),
    food: [
      "Plane eine Mahlzeit für morgen.",
      "Reserviere ein Zeitfenster für deine nächste Mahlzeit.",
      "Schreib drei Dinge für deinen nächsten Einkauf auf.",
    ][answer.meal ?? 0],
  };
  const reflection = [
    "Notiere eine Sache, die dir heute leichtgefallen ist.",
    "Schreibe auf, wann und wo du morgen anfängst.",
    "Überlege, wem du von deinem Ziel erzählen möchtest.",
    "Reserviere für morgen ein kurzes Zeitfenster.",
  ][answer.barrier ?? 0];
  const remaining = selected.filter(goal => goal !== priority);
  const taskCount = answer.pace === "0" ? 3 : 2;
  const ordered = [priority, ...remaining].slice(0, taskCount);
  if (ordered.length < taskCount) ordered.push("reflection");

  const primaryMinutes = ordered.length === 1 ? budget : Math.ceil(budget / 2);
  let remainingMinutes = budget - primaryMinutes;
  return ordered.map((goal, index) => {
    const minutes = index === 0 ? primaryMinutes : Math.floor(remainingMinutes / (ordered.length - index));
    if (index > 0) remainingMinutes -= minutes;
    return { id: goal, label: goal === "reflection" ? reflection : titles[goal], minutes };
  });
}

function render(moveFocus = false) {
  navigation.replaceChildren();
  screen.replaceChildren();
  actions.replaceChildren();
  const flow = steps();
  const index = Math.max(0, flow.findIndex(step => step.id === state.step));
  const step = flow[index];
  const next = () => go(steps().find((item, i, all) => i > 0 && all[i - 1].id === step.id)?.id || "today");
  const today = step.id === "today";
  if (index && !today) {
    action(navigation, "Zurück", () => go(flow[index - 1].id), "back");
    const indicator = make("div", "", "step");
    const label = make("div", "", "step-label");
    label.append(make("span", index <= 3 ? "Deine Ziele" : index >= flow.length - 4 ? "Dein Start" : "Dein Plan"), make("span", index + " / " + (flow.length - 2)));
    const progress = document.createElement("progress");
    progress.max = flow.length - 2;
    progress.value = index;
    progress.setAttribute("aria-label", "Fortschritt im Onboarding");
    indicator.append(label, progress);
    navigation.append(indicator);
  } else {
    const brand = make("div", "", "wordmark");
    const mark = make("i");
    mark.setAttribute("aria-hidden", "true");
    brand.append(mark, "Takt");
    navigation.append(brand);
  }

  const headline = make("h1", today && state.answers.name ? state.answers.name + ", dein Tag." : step.title);
  headline.id = "headline";
  headline.tabIndex = -1;
  screen.append(headline);
  if (step.description) screen.append(make("p", step.description, "lead"));
  if (moveFocus) headline.focus({ preventScroll: true });

  if (!index) {
    screen.append(make("p", "Wähle deine Ziele und finde heraus, welche kleinen Aufgaben heute in deinen Alltag passen.", "lead"));
    screen.append(make("p", "Deine Antworten und dein Fortschritt bleiben in diesem Browser.", "note"));
    action(actions, "Meinen Plan erstellen", next);
    return;
  }

  if (step.choices) {
    const list = make("div", "", "choice-list");
    list.setAttribute("role", "group");
    list.setAttribute("aria-labelledby", "headline");
    let chosen = step.multiple ? [...(state.answers[step.id] || [])] : state.answers[step.id];
    const valid = () => step.multiple ? chosen.length > 0 : step.choices.some(([key]) => key === chosen);
    const forward = action(actions, "Weiter", next);
    forward.disabled = !valid();
    for (const [value, label] of step.choices) {
      const row = make("label", "", "choice");
      const input = document.createElement("input");
      input.name = step.id;
      input.type = step.multiple ? "checkbox" : "radio";
      input.checked = step.multiple ? chosen.includes(value) : chosen === value;
      input.addEventListener("change", () => {
        chosen = step.multiple ? (input.checked ? [...chosen, value] : chosen.filter(item => item !== value)) : value;
        state.answers[step.id] = chosen;
        if (step.id === "goals" && !chosen.includes(state.answers.priority)) delete state.answers.priority;
        forward.disabled = !valid();
        save();
      });
      row.append(input, make("span", label));
      list.append(row);
    }
    screen.append(list);
    return;
  }

  if (step.items) {
    const list = make("ul", "", "summary");
    list.style.paddingLeft = "38px";
    for (const item of step.items) list.append(make("li", item));
    screen.append(list);
    action(actions, "Weiter", next);
    return;
  }

  if (step.id === "name") {
    const form = document.createElement("form");
    const input = make("input", "", "name");
    input.setAttribute("aria-label", "Vorname");
    input.autocomplete = "given-name";
    input.maxLength = 32;
    input.placeholder = "Dein Vorname";
    input.value = state.answers.name || "";
    const forward = action(actions, "Weiter", next);
    forward.disabled = !input.value.trim();
    input.addEventListener("input", () => {
      state.answers.name = input.value.trim();
      forward.disabled = !state.answers.name;
      save();
    });
    form.addEventListener("submit", event => {
      event.preventDefault();
      if (!forward.disabled) next();
    });
    form.append(input);
    screen.append(form);
    action(actions, "Überspringen", () => {
      delete state.answers.name;
      next();
    }, "quiet");
    return;
  }

  if (step.id === "access") {
    action(actions, "Ohne Konto fortfahren", next);
    return;
  }

  const plan = buildPlan();

  if (step.id === "promise") {
    screen.append(make("blockquote", "Heute nehme ich mir " + plan[0].minutes + " Minuten für meinen ersten Schritt.", "promise"));
    screen.append(make("p", plan[0].label, "lead"));
    action(actions, "Weiter zum Tagesplan", next);
    return;
  }

  const budget = plan.reduce((sum, task) => sum + task.minutes, 0);
  const summary = make("p", plan.length + " Aufgaben · " + budget + " Minuten", "lead");
  const key = dateKey();
  const selected = new Set(state.checks[key] || []);
  const count = make("h2");
  function updateCount() {
    count.textContent = plan.filter(task => selected.has(task.id)).length + " von " + plan.length + " erledigt";
  }
  screen.append(summary);
  if (today) {
    screen.append(make("p", new Intl.DateTimeFormat("de", { dateStyle: "full" }).format(new Date()), "note"));
    updateCount();
    screen.append(count);
  }
  const list = make("div", "", "choice-list");
  for (const task of plan) {
    const row = make(today ? "label" : "div", "", today ? "choice task" : "choice");
    if (today) {
      const check = document.createElement("input");
      check.type = "checkbox";
      check.checked = selected.has(task.id);
      check.addEventListener("change", () => {
        const current = dateKey();
        if (current !== key) {
          render(true);
          return;
        }
        if (check.checked) selected.add(task.id);
        else selected.delete(task.id);
        state.checks[key] = [...selected];
        updateCount();
        announcement.textContent = count.textContent;
        save();
      });
      row.append(check);
    }
    row.append(make("span", task.label), make("span", task.minutes + " Min.", "task-time"));
    list.append(row);
  }
  screen.append(list);
  if (today) {
    action(actions, "Plan anpassen", () => go("goals"), "quiet");
    action(actions, "Lokale Daten löschen", () => {
      if (!window.confirm("Deine Antworten und abgehakten Aufgaben in diesem Browser löschen?")) return;
      state = emptyState();
      go("welcome");
    }, "quiet");
  } else {
    action(actions, "Ersten Schritt festlegen", next);
  }
}

window.addEventListener("focus", () => {
  if (state.step === "today") render();
});
render();
