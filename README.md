# CloudWise AI — Demo

This project uses simulated data stored in `data/demo_data.json`.

## Quick start

1. Install Node.js if it is not already installed.
2. Start the server by double-clicking `Start-CloudWise.bat`, or run:
   ```powershell
   npm start
   ```
3. Open <http://localhost:3000> in your browser.
4. Use the sidebar to navigate between pages. Cloud migration and cancellation requests are recorded by the local backend in `data/demo_data.json`. Each migration request includes different source and destination cloud providers and receives a unique six-digit token that is never reused across migration and cancellation flows. Migration requests are tracked by the demo; they do not move cloud workloads or data.

Keep the server running while using the GUI. Admin access follows one required flow: choose **Continue as Admin**, enter the demo PIN `[configure privately]` on the PIN-only screen, then select an admin on the Admin Login screen.

### Admin passwords

Each admin can set a separate password the first time they choose their account after entering the shared admin PIN. Use at least 12 characters and confirm the password. Later sign-ins require that admin's password.

Because first-time setup is authorized by the shared admin PIN, only let the intended admin set up their selected account. Anyone who knows the shared PIN could otherwise claim an account before its owner. If a password is lost, the site owner must arrange a secure reset rather than sharing an admin's password.

For normal use, start the backend with `Start-CloudWise.bat` or `npm start` and open <http://localhost:3000>. The backend stores passwords as salted scrypt hashes in `data/.admin_credentials.json` and protects admin pages with an eight-hour, HTTP-only server session.

For a quick local demo, the PIN and individual passwords also work through VS Code Live Server or directly opened HTML pages. In this fallback mode, salted password hashes and the PIN-passed flag are kept in that browser's local storage/session only; this is a convenience gate, not strong security, and does not sync to other browsers or devices. The demo PIN is `[configure privately]`.

For use from other devices, deploy behind HTTPS. The local HTTP server is intended for development on this computer and should not be exposed to an untrusted network.

## Notes

- No cloud credentials are used.
- Charts are powered by the Chart.js CDN.

## Claro 12
Open Claro and click Enable mic once in Chrome, then grant microphone permission. Say Hey Claro, wait for Yes?, and speak within five seconds. Hey Claro Stop interrupts speech and opens a five-second listening window; Stop returns to standby. Mic off disables listening. Recognition is browser-based and may be affected by speaker echo, browser permissions or network availability. Website navigation and basic page guidance work without Groq; live cloud and contextual questions require GROQ_API_KEY. Conversation context is limited to the current page. Voice recognition is not a system-wide or background assistant.
