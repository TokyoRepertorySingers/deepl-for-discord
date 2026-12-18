const assert = require("node:assert/strict");
const test = require("node:test");
const { Events, MessageFlags } = require("discord.js");
const { registerReactionTranslation } = require("../lib/translateReaction");
const { registerManualTranslation } = require("../lib/manualTranslation");

const translated = "A translated sentence. ".repeat(200);

function captureHandler(register, event) {
  const handlers = new Map();
  register(
    { on: (name, handler) => handlers.set(name, handler), once() {} },
    { translate: async () => translated },
    { error: (message, error) => assert.fail(`${message} ${error}`) }
  );
  return handlers.get(event);
}

function recordSends() {
  const messages = [];
  let sending = false;
  return {
    messages,
    async send(options) {
      assert.equal(sending, false, "send must wait for the previous reply");
      sending = true;
      await new Promise((resolve) => setImmediate(resolve));
      messages.push(options);
      sending = false;
    },
  };
}

function assertCompleteTranslation(messages) {
  assert.ok(messages.length > 1);
  assert.ok(messages.every(({ content }) => content.length <= 2000));
  assert.equal(messages.map(({ content }) => content).join(""), translated);
}

test("reaction translation replies in order to the source message", async () => {
  const handler = captureHandler(registerReactionTranslation, Events.MessageReactionAdd);
  const { messages, send } = recordSends();
  await handler({
    emoji: { name: "🇬🇧" },
    count: 1,
    message: { content: "元の文章", reply: send },
  }, { bot: false });

  assertCompleteTranslation(messages);
  assert.ok(messages.every(({ allowedMentions }) => allowedMentions.repliedUser === false));
});

test("manual translation edits the picker and sends private follow-ups in order", async () => {
  const handler = captureHandler(registerManualTranslation, Events.InteractionCreate);
  const { messages, send } = recordSends();
  await handler({
    isMessageContextMenuCommand: () => false,
    isStringSelectMenu: () => true,
    customId: "manual-translate:channel:message",
    values: ["en"],
    deferUpdate: async () => {},
    client: {
      channels: {
        fetch: async () => ({
          isTextBased: () => true,
          messages: { fetch: async () => ({ content: "元の文章" }) },
        }),
      },
    },
    editReply: send,
    followUp: send,
  });

  assertCompleteTranslation(messages);
  assert.deepEqual(messages[0].components, []);
  assert.ok(messages.slice(1).every(({ flags }) => flags === MessageFlags.Ephemeral));
});
