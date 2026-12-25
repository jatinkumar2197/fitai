# FitAI deployment

## Render

1. Connect the GitHub repository and choose the `backend` root directory.
2. Use Python 3.12, build with `pip install -r requirements.txt` and start with `uvicorn main:app --host 0.0.0.0 --port $PORT`.
3. In [Google AI Studio](https://aistudio.google.com/apikey), create a key for your project. In the Render service, open **Environment → Edit** and add `GEMINI_API_KEY`. Paste the value without quotes. Keep the key on the server and out of Git and Vercel. The optional `GEMINI_MODEL` defaults to `gemini-3.5-flash-lite`.
4. Choose **Save, rebuild, and deploy**. Verify that `/health` reports version `1.2.0`, provider `gemini` and `ai_configured` set to `true`. This only verifies key presence. Check AI Coach for a real reply and both planners for complete results.
5. Revoke the previously exposed key with its original provider. Remove obsolete provider variables from Render when no longer needed.

## Vercel

1. Choose Vite with root directory `frontend`, build command `npm run build` and output directory `dist`.
2. Set `VITE_API_URL` to the HTTPS origin of the backend, without an `/api` suffix. Redeploy after changing it.
3. Check direct visits and refreshes on `/chat`, `/workout`, `/diet`, `/bmi`, `/schedule`, `/progress`, `/exercises`, `/water` and `/habits`. The rewrite in `frontend/vercel.json` serves the React app for client routes.

## Functional checks

- Test the default three-day workout and seven-day meal plan. Check the day count and the final section. A labeled sample means the AI response was unavailable or incomplete.
- Add a schedule entry and select **Log today**. Verify one more workout on Progress. Use **Undo today** on Schedule to reverse it.
- Transfer weigh-ins and completed workouts via **Export progress** and **Import progress**. Keep the JSON file private. Imports preserve existing records. Other browser data, including chat, is excluded.

## During backend upgrades

Before sending chat or planner details, the browser checks that the API reports Gemini and a configured key. During setup, eligible requests show labeled samples. Chat requires a working Gemini key. A sample does not confirm AI connectivity.
