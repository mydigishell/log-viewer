import './Spinner.css';

interface SpinnerProps {
  size?: 'small' | 'medium' | 'large';
  text?: string;
}

function Spinner({ size = 'medium', text }: SpinnerProps) {
  return (
    <div className={`spinner-container ${size}`}>
      <div className="multi-spinner">
        <div className="spinner-ring ring-1"></div>
        <div className="spinner-ring ring-2"></div>
        <div className="spinner-ring ring-3"></div>
      </div>
      {text && <p className="spinner-text">{text}</p>}
    </div>
  );
}

export default Spinner;