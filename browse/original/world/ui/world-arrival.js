/* Keep the original text, drawing code, controls and event handlers. Only the
   first court matter and the Observatory's setup need a shorter route to them. */
function openHearing() {
  const content = document.getElementById("content");
  if (!content || !document.querySelector(".hd-case")) return;
  const [brief, testimony, decision] = content.children;
  const quote = testimony?.querySelector(".qt");
  const label = brief?.querySelector(".card-label");
  if (!quote || !label || !decision?.querySelector(".opt")) return;

  const witness = document.createElement("div");
  witness.className = "card world-witness";
  // Exhibit the punch line on a small screen. Each is a verbatim passage
  // from the same speaker's complete testimony, which remains in the file.
  const quoteText = quote.querySelector(".qt-t").textContent;
  const firstLine = ["My father cooed.", "He knows where they are."].find(line => quoteText.includes(line));
  if (firstLine) {
    const excerpt = quote.cloneNode(true);
    const passage = quoteText.slice(quoteText.indexOf(firstLine)).replace(/"$/, "");
    excerpt.querySelector(".qt-t").textContent = "“" + passage + "”";
    witness.append(excerpt);
  } else {
    witness.append(quote);
  }
  const evidence = document.createElement("details");
  evidence.className = "world-evidence";
  const summary = document.createElement("summary");
  summary.textContent = label.textContent;
  label.remove();
  evidence.append(summary, brief, testimony);
  content.prepend(witness, evidence);
}

function openApparatus() {
  const descriptor = document.querySelector("main.obm-page > .obm-designation");
  const framing = descriptor?.nextElementSibling;
  if (!framing?.classList.contains("obm-framing")) return;
  const setting = document.createElement("details");
  setting.className = "world-apparatus-context";
  const summary = document.createElement("summary");
  summary.className = descriptor.className;
  summary.append(...descriptor.childNodes);
  descriptor.replaceWith(setting);
  setting.append(summary, framing);
  const figure = document.querySelector("[data-apparatus]");
  const range = figure?.querySelector(".obm-coup");
  if (range && !figure.querySelector(".obm-btn")) {
    // Resonance's only input is the source dial. Put it beside its plot.
    figure.querySelector(".obm-stage").after(range);
  }
}

function keyboardChoices() {
  document.addEventListener("keydown", event => {
    if ((event.key === "Enter" || event.key === " ") &&
        event.target.matches('.opt[role="button"], a[role="button"]:not([href])')) {
      event.preventDefault();
      event.target.click();
    }
  });
  if (!document.getElementById("profileList")) return;
  // On SecondNest many source links have a click handler but no href.
  const enable = () => document.querySelectorAll('a:not([href]):not([role])').forEach(link => {
    link.setAttribute("role", "button");
    link.tabIndex = 0;
  });
  enable();
  new MutationObserver(enable).observe(document.body, {childList: true, subtree: true});
}

document.addEventListener("DOMContentLoaded", () => {
  openHearing();
  openApparatus();
  keyboardChoices();
  const form = document.getElementById("cs1-form");
  form?.addEventListener("submit", event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    const message = document.getElementById("cs1-error");
    message.textContent = "Private preview. Correspondence stays on this device.";
    message.classList.add("is-shown");
  }, true);
});
