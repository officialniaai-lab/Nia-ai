
"use strict";

window.NIABrain = (() => {

  const API_URL =
    "https://nia-brain.official-nia-ai.workers.dev";

  const memory = {
    name: "",
    lastQuestion: "",
    conversation: []
  };

  function clean(text) {
    return String(text || "").trim();
  }

  function remember(user, answer) {
    memory.conversation.push({
      user,
      nia: answer,
      time: Date.now()
    });

    if (memory.conversation.length > 30) {
      memory.conversation.shift();
    }

    memory.lastQuestion = user;
  }

  async function reply(input, context = {}) {

    const message = clean(input);

    if (!message) {
      return "Kuch bolo, main sun rahi hoon! 💜";
    }

    const previousHistory = Array.isArray(context.history)
      ? context.history.slice(0, -1).slice(-10)
      : [];

    const history = previousHistory.map(item => ({
      role: item.who === "user" ? "user" : "model",
      parts: [{
        text: String(item.text || "")
      }]
    }));

    const profile = context.profile || {};

    const savedMemory = Array.isArray(context.memory)
      ? context.memory
      : [];

    const userContext = [
      profile.name ? "User name: " + profile.name : "",
      profile.about ? "About user: " + profile.about : "",
      savedMemory.length
        ? "User memories: " + savedMemory.join("; ")
        : ""
    ].filter(Boolean).join("\n");

    try {

      const response = await fetch(API_URL, {
        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          message: userContext
            ? "User context:\n" + userContext +
              "\n\nUser message: " + message
            : message,

          history: history
        })
      });

      const raw = await response.text();

      let result;

      try {
        result = JSON.parse(raw);
      } catch {
        throw new Error(
          "Invalid server response: " + raw.slice(0, 200)
        );
      }

      if (!response.ok) {
        throw new Error(
          "HTTP " + response.status + ": " +
          (result.error || "Server error")
        );
      }

      if (!result.reply) {
        throw new Error(
          result.error || "Empty AI response"
        );
      }

      remember(message, result.reply);

      return result.reply;

    } catch (error) {

      console.error("NIA CLOUD ERROR:", error);

      return "NIA ERROR: " +
        (error.message || "Unknown connection error");
    }
  }

  function getMemory() {
    return {
      name: memory.name,
      lastQuestion: memory.lastQuestion,
      conversation: [...memory.conversation]
    };
  }

  function clearMemory() {
    memory.name = "";
    memory.lastQuestion = "";
    memory.conversation = [];
  }

  return {
    reply,
    getMemory,
    clearMemory
  };

})();
