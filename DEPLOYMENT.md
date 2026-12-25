# FitAI deployment

## Render

1. Connect the GitHub repository and choose the `backend` root directory.
2. Use Python 3.12, build with `pip install -r requirements.txt` and start with `uvicorn main:app --host 0.0.0.0 --port $PORT`.
3. In Environment, set `OPENROUTER_API_KEY` to a new key from [OpenRouter](https://openrouter.ai/settings/keys). Keep the key on the server. Revoke any previously exposed keys. The optional `OPENROUTER_MODEL` defaults to `openrouter/free`.
4. Deploy and check `/health` for version 1.1.0. The `ai_configured` field checks key presence only. Confirm that chat replies and that both planners produce complete output with `source` set to `ai`.

## Vercel

1. Choose Vite with root directory `frontend`, build command `npm run build` and output directory `dist`.
2. Set `VITE_API_URL` to the HTTPS origin of the backend, without an `/api` suffix. Redeploy after changing it.
3. Check direct visits and refreshes on `/chat`, `/workout`, `/diet`, `/bmi`, `/schedule`, `/progress`, `/exercises`, `/water` and `/habits`. The rewrite in `frontend/vercel.json` serves the React app for client routes.

## Functional checks

- Test the default three-day workout and seven-day meal plan. Check the day count and the final section. A labeled sample means the AI response was unavailable or incomplete.
- Add a schedule entry and select **Log today**. Verify one more workout on Progress. Use **Undo today** on Schedule to reverse it.
- Transfer weigh-ins and completed workouts via **Export progress** and **Import progress**. Keep the JSON file private. Imports preserve existing records. Other browser data, including chat, is excluded.

## During backend upgrades

The client checks `/health` before requesting a plan. When the original API reports only its healthy status, the client asks the same server's chat endpoint for one compact row per day without saving a chat message. It requires consecutive day numbers and four populated fields per row. Version 1.1.0 handles validation on the server instead. If a request fails, eligible forms show a labeled general sample. A sample is not evidence of a working AI provider.
