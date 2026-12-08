export function StartModal(props: {
  title: string; rules: string[]; button: string; busy: boolean; onStart: () => void;
}) {
  return (
    <div className="overlay">
      <div className="modal">
        <h2>{props.title}</h2>
        <ul>{props.rules.map((r) => <li key={r}>{r}</li>)}</ul>
        <button className="primary" disabled={props.busy} onClick={props.onStart}>
          {props.button}
        </button>
      </div>
    </div>
  );
}