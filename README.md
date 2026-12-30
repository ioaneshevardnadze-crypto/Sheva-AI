# ShevaAI
პირადი AI ჩატი და API, რომელიც Claude Fable 5.2-ზე მუშაობს.

## გაშვება (Windows)
1. დააყენე Node.js (LTS): https://nodejs.org
2. აიღე API გასაღები https://platform.claude.com -ზე და შეავსე ბალანსი.
3. ZIP ამოაარქივე და გახსენი `start.bat`. პირველ ჯერზე ჩასვი გასაღები `ANTHROPIC_API_KEY=`-ის შემდეგ და შეინახე.

Mac/Linux: `cp .env.example .env`, ჩაწერე გასაღები, შემდეგ `node server.js`.

## შენი API
`POST http://localhost:3000/v1/chat`
```js
const r = await fetch("http://localhost:3000/v1/chat", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ messages: [{ role: "user", content: "გამარჯობა" }], stream: false })
});
console.log((await r.json()).reply);
```
პარამეტრები: `messages`, `effort` (low, medium, high, xhigh, max), `web_search`, `system`, `stream`.

## კარგია იცოდე
- ფასი: $8 / 1M შემავალი და $40 / 1M გამომავალი ტოკენი. ვებ-ძებნა ცალკე ფასიანია. დააყენე ხარჯის ლიმიტი.
- იაფი ვარიანტი: `.env`-ში `MODEL=claude-opus-5-6`.
- გასაღები არავის გაუზიარო. `.env` ფაილი არ ატვირთო GitHub-ზე.
- სხვა მოწყობილობიდან წვდომისთვის ჩართე `HOST` და `SHEVA_API_KEY` (მხოლოდ შენს სახლის ქსელში).
