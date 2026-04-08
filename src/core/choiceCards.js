function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getInitials(title) {
  return title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function renderBoardCard({ value, title, meta, description, index, isSelected }) {
  const initials = getInitials(title);
  const order = String(index + 1).padStart(2, "0");

  return `
    <button
      type="button"
      class="choice-card choice-card--board${isSelected ? " is-selected" : ""}"
      data-choice-value="${escapeHtml(value)}"
      aria-pressed="${isSelected ? "true" : "false"}"
    >
      <span class="choice-card__topline">
        ${meta ? `<span class="choice-card__meta">${escapeHtml(meta)}</span>` : '<span class="choice-card__meta">Selection</span>'}
        <span class="choice-card__index">${order}</span>
      </span>
      <span class="choice-card__identity">
        <span class="choice-card__glyph">${escapeHtml(initials || title.slice(0, 1))}</span>
        <span class="choice-card__title-stack">
          <strong class="choice-card__title">${escapeHtml(title)}</strong>
          ${description ? `<span class="choice-card__description">${escapeHtml(description)}</span>` : ""}
        </span>
      </span>
      <span class="choice-card__footer">
        <span class="choice-card__footer-line"></span>
        <span class="choice-card__state">${isSelected ? "Active" : "Review"}</span>
      </span>
    </button>
  `;
}

function renderProfileCard({ value, title, meta, description, isSelected }) {
  const initials = getInitials(title);

  return `
    <button
      type="button"
      class="choice-card choice-card--profile${isSelected ? " is-selected" : ""}"
      data-choice-value="${escapeHtml(value)}"
      aria-pressed="${isSelected ? "true" : "false"}"
    >
      <span class="choice-card__profile-mark">${escapeHtml(initials || title.slice(0, 1))}</span>
      <span class="choice-card__profile-body">
        <span class="choice-card__profile-head">
          <strong class="choice-card__title">${escapeHtml(title)}</strong>
          ${meta ? `<span class="choice-card__profile-meta">${escapeHtml(meta)}</span>` : ""}
        </span>
        ${description ? `<span class="choice-card__description">${escapeHtml(description)}</span>` : ""}
      </span>
      <span class="choice-card__state">${isSelected ? "Loaded" : "Inspect"}</span>
    </button>
  `;
}

function renderCommandCard({ value, title, meta, description, index, isSelected }) {
  const order = String(index + 1).padStart(2, "0");

  return `
    <button
      type="button"
      class="choice-card choice-card--command${isSelected ? " is-selected" : ""}"
      data-choice-value="${escapeHtml(value)}"
      aria-pressed="${isSelected ? "true" : "false"}"
    >
      <span class="choice-card__command-header">
        <span class="choice-card__command-index">/${order}</span>
        ${meta ? `<span class="choice-card__command-meta">${escapeHtml(meta)}</span>` : '<span class="choice-card__command-meta">Target runtime</span>'}
      </span>
      <strong class="choice-card__title">${escapeHtml(title)}</strong>
      ${description ? `<span class="choice-card__description">${escapeHtml(description)}</span>` : ""}
      <span class="choice-card__command-footer">${isSelected ? "Dispatch ready" : "Set as target"}</span>
    </button>
  `;
}

export function renderChoiceCards({
  container,
  options,
  selectedValue,
  getValue,
  getTitle,
  getMeta,
  getDescription,
  variant = "board"
}) {
  const renderCard =
    variant === "profile"
      ? renderProfileCard
      : variant === "command"
        ? renderCommandCard
        : renderBoardCard;

  container.innerHTML = options
    .map((option, index) => {
      const value = getValue(option);
      const title = getTitle(option);
      const meta = getMeta ? getMeta(option) : "";
      const description = getDescription ? getDescription(option) : "";
      const isSelected = value === selectedValue;

      return renderCard({
        value,
        title,
        meta,
        description,
        index,
        isSelected
      });
    })
    .join("");
}

export function getChoiceCardValue(event) {
  const button = event.target.closest("[data-choice-value]");

  if (!button) {
    return "";
  }

  return button.dataset.choiceValue || "";
}
