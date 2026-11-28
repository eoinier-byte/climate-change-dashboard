// The "Ask Boreas about {county}" card on the county page (design/County.dc.html). Each button sends its
// question to the chat panel.
//
// Props: countyName, e.g. "Cork"; coastal, true when the county has a coastline
import BoreasIcon from './BoreasIcon';
import { askBoreas } from './boreasEvents';
import '../styles/ask-boreas.css';

export default function AskBoreas({ countyName, coastal }) {
  const questions = [
    coastal ? `Will ${countyName} flood more often?` : `Will ${countyName} get fewer frosty days?`,
    `How will summers feel in ${countyName}?`,
    `Is ${countyName} getting wetter?`,
  ];

  return (
    <div className="ask-boreas" role="group" aria-label={`Ask Boreas about ${countyName}`}>
      <BoreasIcon size="large" />
      <div>
        <p className="ask-boreas__title">Ask Boreas about {countyName}</p>
        <p className="ask-boreas__text">
          The north wind has seen this {coastal ? 'coast' : 'county'} for a long time. Ask in your own words.
        </p>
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
