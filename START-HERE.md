# CloudWise AI 16

Stop any previous CloudWise server with Control+C. Extract the entire folder. On macOS open Terminal and run

    cd ~/Downloads/CloudWiseAI16-Updated
    bash Start-CloudWise.command

Requires Node.js LTS. Dependencies are bundled. The launcher opens http://localhost:3000/login.html on macOS. Keep Terminal open. Stop with Control+C.

The new eight-digit PIN is already set in .env. The second admin login is unchanged. The launcher imports missing Groq and SMTP settings locally from the first sibling folder with a .env in this order, CloudWiseAI16, CloudWiseAI15, CloudWiseAI 14. It preserves the updated PIN. Without those settings live AI and mail require configuration.

Keep the ZIP and extracted project private. They include your admin PIN, customer records, credential hashes and history from the supplied snapshot. Later changes on your Mac are separate. This is a local demo.
