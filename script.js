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
