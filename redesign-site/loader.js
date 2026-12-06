fetch("content.json", { cache: "no-store" })
  .then((response) => response.json())
  .then((data) => {
    window.SITE = data;
    const script = document.createElement("script");
    script.src = "script.js";
    document.body.append(script);
  })
  .catch(() => {
    document.body.insertAdjacentHTML("afterbegin", "<p style='padding:2rem'>Could not load the content. Please refresh.</p>");
  });
