{/* <script> */}
    const chatLog = document.getElementById('chat-log');
    const form = document.getElementById('chat-form');
    const textarea = document.getElementById('message-input');

    const templateSystemMessage = {
        role: 'system',
        content: 'You are a helpful assistant who gives concise, developer-friendly responses.'
    };
    const messages = [templateSystemMessage];

    function appendMessage(role, content) {
        const bubble = document.createElement('div');
        bubble.className = `message ${role}`;
        bubble.textContent = content;
        chatLog.appendChild(bubble);
        chatLog.scrollTop = chatLog.scrollHeight;
        return bubble;
    }

    async function sendMessage(event) {
        event.preventDefault();

        const prompt = textarea.value.trim();
        if (!prompt) return;

        appendMessage('user', prompt);
        messages.push({ role: 'user', content: prompt });
        textarea.value = '';

        const response = await fetch('/api/chat/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages })
        });

        const assistantBubble = appendMessage('assistant', '');
        let assistantReply = '';

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });

            let boundary;
            while ((boundary = buffer.indexOf('\n\n')) >= 0) {
                const rawEvent = buffer.slice(0, boundary).trim();
                buffer = buffer.slice(boundary + 2);
                if (!rawEvent) continue;

                const lines = rawEvent.split('\n');
                let eventName = 'message';
                let dataText = '';

                for (const line of lines) {
                    if (line.startsWith('event:')) eventName = line.slice(6).trim();
                    if (line.startsWith('data:')) dataText += line.slice(5).trim();
                }

                if (!dataText) continue;

                const payload = JSON.parse(dataText);
                if (eventName === 'delta' || eventName === 'done') {
                    if (payload.text) {
                        if (eventName === 'done') assistantReply = payload.text;
                        else assistantReply += payload.text;
                        assistantBubble.textContent = assistantReply;
                    }
                }
            }
        }

        buffer += decoder.decode();
        messages.push({ role: 'assistant', content: assistantReply });
    }

    appendMessage('system', templateSystemMessage.content);
    form.addEventListener('submit', sendMessage);
// </script>
