import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import { fitText } from './lib/textsize.js';

fitText();
createRoot(document.getElementById('root')).render(<App />);
