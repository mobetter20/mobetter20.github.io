function chooseRandom(event) {
  const link = event.target.closest("a[data-random]");
  if (!link || event.defaultPrevented || event.button || event.metaKey ||
      event.ctrlKey || event.shiftKey || event.altKey) return;
  const choices = link.dataset.random.split(",").filter(Boolean);
  if (!choices.length) return;
  event.preventDefault();
  const slug = choices[Math.floor(Math.random() * choices.length)];
  location.assign("/browse/" + encodeURIComponent(slug) + ".html");
}

document.addEventListener("click", chooseRandom);
