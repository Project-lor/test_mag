import { t } from "../core/i18n.js?v=20260622-instagram";

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export function renderLockedTestAccess(container, { envelope, onUnlock }) {
  function render() {
    container.replaceChildren();
    container.classList.add("app--runner");
    container.setAttribute("aria-busy", "false");

    const back = createElement("a", "back-link", t("runner.backToTests"));
    back.href = "./";
    const panel = createElement("section", "locked-access");
    const icon = createElement("span", "locked-access__icon", "🔒");
    icon.setAttribute("aria-hidden", "true");
    const label = createElement("p", "locked-access__label", t("locked.label"));
    const title = createElement("h1", "locked-access__title", envelope.title);
    const description = createElement(
      "p",
      "locked-access__description",
      envelope.description,
    );
    const form = createElement("form", "locked-access__form");
    const field = createElement("label", "locked-access__field");
    field.htmlFor = "locked-test-code";
    field.append(createElement("span", "", t("locked.inputLabel")));
    const input = createElement("input", "locked-access__input");
    input.id = "locked-test-code";
    input.type = "password";
    input.required = true;
    input.autocomplete = "off";
    input.spellcheck = false;
    input.setAttribute("aria-describedby", "locked-test-note locked-test-error");
    field.append(input);
    const error = createElement("p", "locked-access__error");
    error.id = "locked-test-error";
    error.setAttribute("role", "alert");
    error.hidden = true;
    const submit = createElement(
      "button",
      "runner-button runner-button--primary",
      t("locked.open"),
    );
    submit.type = "submit";
    const note = createElement("p", "locked-access__note", t("locked.note"));
    note.id = "locked-test-note";
    form.append(field, error, submit, note);

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const accessCode = input.value;
      input.value = "";
      error.hidden = true;
      input.disabled = true;
      submit.disabled = true;
      submit.textContent = t("locked.opening");
      container.setAttribute("aria-busy", "true");
      try {
        await onUnlock(accessCode);
      } catch {
        container.setAttribute("aria-busy", "false");
        input.disabled = false;
        submit.disabled = false;
        submit.textContent = t("locked.open");
        error.textContent = t("locked.invalidCode");
        error.hidden = false;
        input.focus();
      }
    });

    panel.append(icon, label, title, description, form);
    container.append(back, panel);
    input.focus();
  }

  render();
  return { rerender: render };
}
