const TelegramBot = require('node-telegram-bot-api');
const fs = require('fs');
const path = require('path');

// --- Configuration ---
const TOKEN = process.env.TELEGRAM_BOT_TOKEN;

if (!TOKEN) {
  console.error('Error: TELEGRAM_BOT_TOKEN environment variable is not set.');
  console.error('Usage: TELEGRAM_BOT_TOKEN=your_token_here node bot.js');
  process.exit(1);
}

// --- Load Questions ---
const questionsPath = path.join(__dirname, 'questions.json');
const allQuestions = JSON.parse(fs.readFileSync(questionsPath, 'utf8'));

// --- State ---
// Tracks active quiz sessions per chat: { chatId: { questions, currentIndex, score } }
const sessions = new Map();

// --- Bot Setup ---
const bot = new TelegramBot(TOKEN, { polling: true });

console.log('Bot is running...');

// --- Helper Functions ---

function shuffleArray(array) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function getOptionLetter(index) {
  return String.fromCharCode(0x41 + index); // A, B, C, D
}

function buildQuestionMessage(question, questionNumber, totalQuestions) {
  let text = `*Question ${questionNumber}/${totalQuestions}*\n\n`;
  text += `${question.question}\n\n`;

  question.options.forEach((option, i) => {
    text += `${getOptionLetter(i)}. ${option}\n`;
  });

  return text;
}

function buildAnswerKeyboard(optionCount) {
  const buttons = [];
  for (let i = 0; i < optionCount; i++) {
    buttons.push({
      text: getOptionLetter(i),
      callback_data: `answer_${i}`,
    });
  }
  return { inline_keyboard: [buttons] };
}

function sendQuestion(chatId) {
  const session = sessions.get(chatId);
  if (!session) return;

  const question = session.questions[session.currentIndex];
  const text = buildQuestionMessage(
    question,
    session.currentIndex + 1,
    session.questions.length
  );

  const keyboard = buildAnswerKeyboard(question.options.length);

  bot.sendMessage(chatId, text, {
    parse_mode: 'Markdown',
    reply_markup: keyboard,
  });
}

function sendSummary(chatId, session) {
  const total = session.questions.length;
  const score = session.score;
  const percentage = Math.round((score / total) * 100);

  let emoji;
  if (percentage === 100) emoji = '🏆';
  else if (percentage >= 70) emoji = '👏';
  else if (percentage >= 50) emoji = '👍';
  else emoji = '💪';

  const text =
    `${emoji} *Quiz Complete!*\n\n` +
    `Score: *${score}/${total}* (${percentage}%)\n\n` +
    `To start a new quiz use /quiz\n` +
    `To pick a number of questions use /quiz <number>`;

  bot.sendMessage(chatId, text, { parse_mode: 'Markdown' });
}

// --- Command Handlers ---

bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  const welcome =
    `*Welcome to the Code Quiz Bot!* 🎓\n\n` +
    `I'll ask you programming questions in JavaScript and Python.\n\n` +
    `*Commands:*\n` +
    `/quiz - Start a quiz with 5 random questions\n` +
    `/quiz <number> - Start a quiz with a specific number of questions\n` +
    `/stop - Stop the current quiz\n` +
    `/help - Show this message`;

  bot.sendMessage(chatId, welcome, { parse_mode: 'Markdown' });
});

bot.onText(/\/help/, (msg) => {
  const chatId = msg.chat.id;
  const help =
    `*Code Quiz Bot - Help* 🎓\n\n` +
    `*Commands:*\n` +
    `/quiz - Start a quiz with 5 random questions\n` +
    `/quiz <number> - Start a quiz with a custom number of questions (1-${allQuestions.length})\n` +
    `/stop - Stop the current quiz\n` +
    `/help - Show this message\n\n` +
    `*How it works:*\n` +
    `1. Start a quiz with /quiz\n` +
    `2. Read the code question\n` +
    `3. Press the button matching your answer (A/B/C/D)\n` +
    `4. Get feedback and explanation\n` +
    `5. See your final score at the end`;

  bot.sendMessage(chatId, help, { parse_mode: 'Markdown' });
});

bot.onText(/\/quiz(?:\s+(\d+))?/, (msg, match) => {
  const chatId = msg.chat.id;

  if (sessions.has(chatId)) {
    bot.sendMessage(
      chatId,
      'You already have an active quiz. Use /stop to end it first.'
    );
    return;
  }

  let count = match[1] ? parseInt(match[1], 10) : 5;
  count = Math.max(1, Math.min(count, allQuestions.length));

  const questions = shuffleArray(allQuestions).slice(0, count);

  sessions.set(chatId, {
    questions,
    currentIndex: 0,
    score: 0,
  });

  bot.sendMessage(
    chatId,
    `*Starting a quiz with ${count} questions. Good luck!* 🚀`,
    { parse_mode: 'Markdown' }
  ).then(() => {
    sendQuestion(chatId);
  });
});

bot.onText(/\/stop/, (msg) => {
  const chatId = msg.chat.id;
  const session = sessions.get(chatId);

  if (!session) {
    bot.sendMessage(chatId, 'No active quiz. Use /quiz to start one.');
    return;
  }

  sendSummary(chatId, session);
  sessions.delete(chatId);
});

// --- Answer Handling ---

bot.on('callback_query', (query) => {
  const chatId = query.message.chat.id;
  const messageId = query.message.message_id;
  const data = query.data;

  if (!data.startsWith('answer_')) return;

  const session = sessions.get(chatId);
  if (!session) {
    bot.answerCallbackQuery(query.id, {
      text: 'No active quiz. Use /quiz to start.',
    });
    return;
  }

  const selectedIndex = parseInt(data.split('_')[1], 10);
  const question = session.questions[session.currentIndex];
  const isCorrect = selectedIndex === question.answer;

  if (isCorrect) {
    session.score++;
  }

  // Remove the inline keyboard from the answered question
  bot.editMessageReplyMarkup(
    { inline_keyboard: [] },
    { chat_id: chatId, message_id: messageId }
  );

  // Send feedback
  const selectedLetter = getOptionLetter(selectedIndex);
  const correctLetter = getOptionLetter(question.answer);

  let feedback;
  if (isCorrect) {
    feedback = `✅ *Correct!* (${selectedLetter})\n\n${question.explanation}`;
  } else {
    feedback = `❌ *Wrong!* You answered ${selectedLetter}, the correct answer is *${correctLetter}*.\n\n${question.explanation}`;
  }

  bot.answerCallbackQuery(query.id, {
    text: isCorrect ? '✅ Correct!' : '❌ Wrong!',
  });

  bot.sendMessage(chatId, feedback, { parse_mode: 'Markdown' }).then(() => {
    // Move to next question or finish
    session.currentIndex++;

    if (session.currentIndex < session.questions.length) {
      sendQuestion(chatId);
    } else {
      sendSummary(chatId, session);
      sessions.delete(chatId);
    }
  });
});

// --- Error Handling ---

bot.on('polling_error', (error) => {
  console.error('Polling error:', error.code, error.message);
});
