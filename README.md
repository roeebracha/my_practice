# Telegram Code Quiz Bot

A Telegram bot that quizzes you with programming questions in JavaScript and Python.

## Setup

1. Create a bot via [@BotFather](https://t.me/BotFather) on Telegram and get your bot token.

2. Install dependencies:

```bash
npm install
```

3. Run the bot:

```bash
TELEGRAM_BOT_TOKEN=your_token_here npm start
```

## Commands

| Command | Description |
|---------|-------------|
| `/start` | Welcome message and instructions |
| `/quiz` | Start a quiz with 5 random questions |
| `/quiz <N>` | Start a quiz with N questions |
| `/stop` | Stop the current quiz |
| `/help` | Show help message |

## Adding Questions

Edit `questions.json` to add more questions. Each question follows this format:

```json
{
  "question": "The question text (supports markdown code blocks)",
  "options": ["Option A", "Option B", "Option C", "Option D"],
  "answer": 1,
  "explanation": "Explanation shown after answering"
}
```

`answer` is the zero-based index of the correct option.
