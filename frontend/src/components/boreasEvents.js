// How another part of the page asks Boreas a question: it sends this browser event with the question's
// text, and ChatPanel opens and sends it the same way as a typed one.
export const ASK_EVENT = 'boreas:ask';

export const askBoreas = (question) => window.dispatchEvent(new CustomEvent(ASK_EVENT, { detail: question }));

// With no question, the panel just opens
export const openBoreas = () => askBoreas('');
