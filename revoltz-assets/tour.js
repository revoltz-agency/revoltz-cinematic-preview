const byId = (id) => document.getElementById(id);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const stops = byId("stops"),
  trigger = document.querySelector("#lift button");
const links = [...stops.children];
function expand(open) {
  stops.hidden = !open;
  trigger.setAttribute("aria-expanded", open);
}
trigger.onclick = () => expand(stops.hidden);
document.addEventListener("click", (e) => {
  if (!trigger.contains(e.target)) expand(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !stops.hidden) {
    expand(false);
    trigger.focus();
  }
});
byId("lift").onfocusout = (e) => {
  if (e.relatedTarget && !byId("lift").contains(e.relatedTarget)) expand(false);
};
let current;
function track() {
  const active =
    links
      .filter(
        (a) =>
          byId(a.hash.slice(1)).getBoundingClientRect().top <=
          innerHeight * 0.4,
      )
      .pop() || links[0];
  if (current === active) return;
  current?.removeAttribute("aria-current");
  current = active;
  active.setAttribute("aria-current", "location");
  trigger.textContent = active.textContent;
}
addEventListener("scroll", track, { passive: true });
addEventListener("resize", track);
track();
let count = 0;
byId("scan").onclick = () => {
  byId("dish").disabled = false;
  byId("ticket").textContent = "Menu open · Tap the dish to add it.";
  byId("scan").disabled = true;
};
byId("dish").onclick = () => {
  byId("send").disabled = false;
  byId("send").textContent = "Send cart (" + ++count + ")";
};
byId("send").onclick = () => {
  byId("ticket").textContent =
    "Kitchen ticket · Table 01 / " + count + " × Masala dosa";
  count = 0;
  byId("send").textContent = "Send cart (0)";
  byId("send").disabled = true;
};
function calculate() {
  const inputs = ["orders", "bill"].map(byId);
  byId("saving").textContent = inputs.every((i) => i.value && i.validity.valid)
    ? "Rs " +
      (inputs[0].value * inputs[1].value * 6).toLocaleString("en-IN", {
        maximumFractionDigits: 2,
      }) +
      " / month"
    : "Enter valid, non-negative amounts.";
}
byId("orders").oninput = byId("bill").oninput = calculate;
calculate();
let token = 9,
  serving = 7,
  booking = "";
function update() {
  byId("next").disabled = token === serving;
  byId("queue").textContent =
    booking +
    " · Token " +
    token +
    (token === serving ? " · Your turn" : " · Now serving " + serving);
}
byId("book").onclick = () => {
  booking = byId("doctor").value + " / " + byId("slot").value;
  token = serving + 2;
  update();
};
byId("next").onclick = () => {
  serving++;
  update();
};
const choices = [...byId("styles").children];
choices.forEach(
  (button, index) =>
    (button.onclick = () => {
      const change = () => {
        choices.forEach((b) => b.setAttribute("aria-pressed", b === button));
        byId("sample").dataset.style = index;
      };
      if (document.startViewTransition && !reduced.matches)
        document.startViewTransition(change);
      else change();
    }),
);
if (matchMedia("(hover:hover) and (pointer:fine)").matches) {
  document
    .querySelectorAll(".pricing-scene>div,.lab button,.opening-scroll")
    .forEach((el) => {
      el.onpointermove = (e) => {
        if (reduced.matches) return;
        const r = el.getBoundingClientRect(),
          x = (e.clientX - r.left) / r.width - 0.5,
          y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = el.matches("div")
          ? "perspective(800px) rotateY(" +
            x * 10 +
            "deg) rotateX(" +
            -y * 10 +
            "deg)"
          : "translate(" + x * 6 + "px," + y * 5 + "px)";
        el.style.setProperty("--spot-x", 50 + x * 100 + "%");
        el.style.setProperty("--spot-y", 50 + y * 100 + "%");
      };
      el.onpointerleave = () => (el.style.transform = "");
    });
}
if (!reduced.matches)
  import("./motion.mjs").then(({ animate }) => {
    const observer = new IntersectionObserver((entries) =>
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        observer.unobserve(target);
        if (!reduced.matches)
          animate(
            target,
            {
              opacity: [0.35, 1],
              transform: ["translateY(14px)", "translateY(0)"],
            },
            { duration: 0.45 },
          );
      }),
    );
    document
      .querySelectorAll(".lab,.pack")
      .forEach((el) => observer.observe(el));
  });
