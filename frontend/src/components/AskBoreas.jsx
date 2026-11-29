// The "Ask Boreas about ..." strip on the county page and the Flooding page (design/County.dc.html and
// Flooding.dc.html). Each button sends its question to the chat panel.
//
// Props: title; text, the line under it; questions, the button labels, which are also what is asked
import BoreasIcon from './BoreasIcon';
import { askBoreas } from './boreasEvents';
import '../styles/ask-boreas.css';

export default function AskBoreas({ title, text, questions }) {
  return (
    <div className="ask-boreas" role="group" aria-label={title}>
      <BoreasIcon size="large" />
      <div>
        <p className="ask-boreas__title">{title}</p>
        <p className="ask-boreas__text">{text}</p>
      </div>
      <div className="ask-boreas__questions">
        {questions.map((question) => (
          <button key={question} type="button" onClick={() => askBoreas(question)}>
            {question}
          </button>
        ))}
      </div>
    </div>
  );
}
