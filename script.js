// ID card: click, tap, Enter or Space turns it over.
const idButton = document.querySelector(".id-button");
const idFront = document.querySelector(".id-front");
const idBack = document.querySelector(".id-back");

idButton.addEventListener("click", () => {
  const showBack = idButton.getAttribute("aria-expanded") !== "true";
  idButton.setAttribute("aria-expanded", showBack);
  // Screen readers only get the side that is facing up.
  idFront.setAttribute("aria-hidden", showBack);
  idBack.setAttribute("aria-hidden", !showBack);
});

// Folders: click or tap opens one; its tab closes it again.
function setFolder(folder, open) {
  folder.classList.toggle("is-open", open);
  folder.querySelector(".folder-tab").setAttribute("aria-expanded", open);
}

document.querySelectorAll(".folder").forEach((folder) => {
  folder.addEventListener("click", (event) => {
    const isOpen = folder.classList.contains("is-open");
    if (!isOpen || event.target.closest(".folder-tab")) setFolder(folder, !isOpen);
  });
});

// The objects in the box open their folder; the link itself does the scrolling.
function openFromHash(hash) {
  const target = hash.length > 1 && document.getElementById(hash.slice(1));
  if (target && target.matches(".folder")) setFolder(target, true);
}

document.querySelectorAll('.object[href^="#"]').forEach((link) => {
  link.addEventListener("click", () => openFromHash(link.hash));
});
openFromHash(location.hash);

// Placeholder for any project picture that is missing.
document.querySelectorAll(".card-pic > img:not(.shot)").forEach((img) => {
  const usePlaceholder = () => {
    const box = document.createElement("div");
    box.className = "no-picture";
    box.textContent = "Picture coming soon";
    img.replaceWith(box);
  };
  img.addEventListener("error", usePlaceholder);
});

// SkillScope: flip through the pictures in order, then back to the first.
document.querySelectorAll(".flipper").forEach((flipper) => {
  const shots = [...flipper.querySelectorAll(".shot")];
  const status = flipper.querySelector(".flipper-status");
  let current = 0;

  function show(index) {
    current = (index + shots.length) % shots.length;
    shots.forEach((shot, i) => {
      shot.classList.toggle("is-past", i < current);
      shot.classList.toggle("is-next", i > current);
      shot.setAttribute("aria-hidden", i !== current);
    });
    status.innerHTML = `${current + 1} of ${shots.length}<span class="sr-only">: ${shots[current].dataset.caption}</span>`;
  }

  flipper.querySelector(".flip-prev").addEventListener("click", () => show(current - 1));
  flipper.querySelector(".flip-next").addEventListener("click", () => show(current + 1));
  show(0);
});

// Project cards: click, tap, Enter or Space turns one over.
document.querySelectorAll(".card").forEach((card) => {
  const button = card.querySelector(".card-button");
  card.addEventListener("click", (event) => {
    // SkillScope's picture controls work without turning the card.
    if (event.target.closest(".flipper-controls")) return;
    const flipped = card.classList.toggle("is-flipped");
    button.setAttribute("aria-expanded", flipped);
    // The side facing away can't be tabbed to or read out.
    card.querySelector(".card-front").inert = flipped;
    card.querySelector(".card-back").inert = !flipped;
  });
});
